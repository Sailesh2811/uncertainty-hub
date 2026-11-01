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
import VqaLoopTable from './figures/VqaLoopTable.jsx'
import AnsatzExpressibility from './figures/AnsatzExpressibility.jsx'
import PlateauDepth from './figures/PlateauDepth.jsx'
import OptimizerRace from './figures/OptimizerRace.jsx'
import VariationalRecap from './figures/VariationalRecap.jsx'
import './chapters.css'

/**
 * Variational Quantum Algorithms, the first lesson of the Advanced Quantum
 * Algorithms elective (AICTE, 2026-10), and the research track's first
 * hand-built chapter. Part 1's "Where this elective starts" card is the
 * syllabus review of the textbook algorithms.
 *
 * Every other algorithm chapter in this course owns one worked example and
 * derives it start to finish. This one cannot do that honestly, because its
 * subject is not one algorithm: VQE and QAOA already have their own
 * chapters, each with its own Hamiltonian or graph carried the whole way
 * through, and re-deriving either one here would either contradict those
 * chapters' numbers or just repeat them. So this chapter's job is the one
 * neither of those can do from inside a single running example: say what
 * is true of every algorithm in the family, using evidence that is not
 * specific to any one of them.
 *
 * That constraint shapes every figure. The loop table (part 1) uses VQE and
 * QAOA as two of its three columns but computes nothing about either — it is
 * a taxonomy, not a derivation, and a variational classifier is the third
 * column precisely because neither earlier chapter can supply it. The
 * expressibility figure (part 2) runs on a bare two-qubit register with no
 * Hamiltonian and no graph, because the claim — an entangling ansatz reaches
 * further across Hilbert space than a product one — is a fact about circuit
 * structure that has nothing to do with what the circuit is for. The
 * plateau figure (part 3) reuses `plateauPoint` from the VQE chapter's own
 * module verbatim, varying an axis that chapter never swept, so its result
 * sits alongside that chapter's rather than against it. The optimizer race
 * (part 4) is not a quantum circuit at all: it is a synthetic cost surface,
 * because the classical half of the loop does not care what produced the
 * number it is climbing, and building it as a stand-in is more honest than
 * dressing it up as a fake ansatz.
 *
 * Every number here was checked against the project's own statevector
 * engine or a closed-form fact before being written down — see
 * figures/vqaSurvey.js and figures/vqaSurvey.test.js, which pin the
 * expressibility and optimizer claims exactly.
 *
 * Voice: as the rest of the course. Short sentences, plain words, no em
 * dashes anywhere a reader sees.
 */

const FIGURES = ['loop', 'express', 'plateau', 'race', 'claims']

/* The closing recap: each claim the chapter made, and what it rests on. */
const RECAP = [
  { claim: 'VQE, QAOA and a variational classifier are one loop with three costs.', rests: 'The four-row comparison: ansatz, cost, optimizer, output (part 1).' },
  { claim: 'One fixed entangler with nothing after it cannot change the fidelity statistics.', rests: 'A unitary applied to both states preserves their overlap. Exact, and checked by the chapter\'s test suite (part 2).' },
  { claim: 'An entangling ansatz reaches the Hilbert space more evenly than a product one.', rests: 'Fidelity variance against layers, next to the Haar value 3/80 (part 2).' },
  { claim: 'A local observable resists barren plateaus better than a global one.', rests: 'The gradient variance measurement from the VQE lesson, growing width and depth together.' },
  { claim: 'That local advantage shrinks as depth grows at fixed width.', rests: 'The local-to-global variance ratio at five qubits, falling toward 1 (part 3).' },
  { claim: 'Gradient and gradient-free optimizers spend evaluations differently.', rests: 'Cost against circuit evaluations on one synthetic surface, with shot noise on the pattern search (part 4).' },
  { claim: 'No VQA has a proof of advantage over the best classical method.', rests: 'An open question. Nothing in this chapter settles it either way.' },
]

const RECORD = [
  { k: 'Assumes', v: <>The hybrid loop and parameter-shift rule from <LessonLink id="vqe" />, and the cost-and-mixer construction from <LessonLink id="qaoa" /></> },
  { k: 'Figures', v: '5: three live figures, a reference table, and a closing recap table' },
  { k: 'Ends with', v: 'A guided lab and this lesson\'s open research questions' },
]

export default function VariationalQuantumAlgorithmsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('variational_quantum_algorithms', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="variational_quantum_algorithms"
        title="Variational Quantum Algorithms"
        lede="VQE and QAOA are not two unrelated tricks. They are the same hybrid loop, wearing a different cost function, and this chapter is about the loop itself: the design choices every member of the family shares, the failure mode every member of the family is vulnerable to, and the classical search that has to run underneath all of it."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Name the four things any VQA has to supply, and place VQE, QAOA, and a variational classifier into the same table.</li>
            <li>Explain why an ansatz's reach and its trainability pull in opposite directions, with a measured number behind each side.</li>
            <li>Show that the barren-plateau advantage of a local observable is not permanent, and say what erodes it.</li>
            <li>Compare a gradient-based and a gradient-free classical optimizer on equal footing, in circuit evaluations rather than in iterations.</li>
            <li>Say which claims about the family rest on a measurement, and which are still open questions.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-loop') && (
      <Part
        id="part-loop"
        index={1}
        eyebrow="The shared shape"
        title="One loop, wearing three different costs"
        lede="Before any of this chapter's own arithmetic, the claim that makes it worth writing at all: VQE, QAOA, and a variational classifier are the same algorithm, up to what plays the role of the cost."
      >
        <Split>
        <Prose>
          <p>
            A variational quantum algorithm is a loop with a fixed shape. A
            parameterized circuit, the ansatz, prepares a trial state. A
            measurement turns that state into a number, the cost. A classical
            optimizer looks at the cost, and sometimes its gradient, and
            proposes new parameters. The loop repeats until the cost stops
            improving by more than the noise on it.
          </p>
          <MathText value="C(\theta) \;=\; \langle \psi(\theta)|\,\hat{O}\,|\psi(\theta)\rangle" display />
          <p>
            Here O is whatever observable the problem calls for. An observable
            is a Hermitian matrix whose expectation value a measurement can
            estimate. In <LessonLink id="vqe" />, O is a molecular Hamiltonian
            and the loop minimizes an energy. In <LessonLink id="qaoa" />, the
            quantity read off is a cut count and the loop maximizes it.
            Nothing about the loop's shape changed between those two lessons.
            Only the letter O and the direction of the arrow did.
          </p>
          <p>
            A third instance shows the pattern is not a coincidence between
            two algorithms. A variational quantum classifier encodes a data
            point into a circuit, applies trainable rotations, and measures a
            predicted label. It compares that prediction against the true
            label with an ordinary classical loss, such as cross-entropy or
            squared error. The machine learning elective builds one in{' '}
            <LessonLink id="quantum_neural_networks" />.
          </p>
          <p>
            That loss is trained by gradient descent, exactly the way a
            classical neural network's loss is. The ansatz, the cost and the
            objective are all different from VQE's and from QAOA's. The loop
            around them is the same.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="loop"
            label="Four questions, three algorithms"
            caption="Select an algorithm. The same four rows are answered for each: what plays the ansatz, how the cost is read, what the optimizer is doing, and what a finished run hands back."
          >
            <VqaLoopTable />
          </Figure>

          <RealWorld title="Where this elective starts">
            <p>
              The textbook algorithms come first: <LessonLink id="deutsch_jozsa" />,
              Bernstein-Vazirani in <LessonLink id="query_complexity" />,{' '}
              <LessonLink id="grovers_algorithm" /> and{' '}
              <LessonLink id="shors_algorithm" />. Each has a proved speedup,
              and each needs deep, low-error circuits. A variational algorithm
              gives up the proof in order to run on shallow, noisy hardware.
              That trade is why this elective begins here.
            </p>
          </RealWorld>

          <RealWorld title="Use cases, stated honestly">
            <p>
              VQE targets ground state energies of small molecules; the
              elective capstone does this for H2 and LiH. QAOA targets
              combinatorial problems such as Max-Cut and portfolio selection,
              set against classical solvers in{' '}
              <LessonLink id="optimisation_applications" />. Neither has a
              demonstrated advantage over the best classical method on a
              problem of practical size.
            </p>
          </RealWorld>

          <RealWorld title="Why the shape is worth naming on its own">
            <p>
              A team that has built a working VQE pipeline, an ansatz, a
              measurement scheme, a classical optimizer loop, has built most of
              a QAOA pipeline and most of a variational classifier too. The
              expensive parts, getting circuits onto real hardware reliably and
              managing the classical optimizer's interaction with shot noise,
              transfer. Only the cost function and the ansatz change.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <Row>
        <Takeaway>
          A VQA is a loop, not an algorithm: prepare, measure, optimize,
          repeat. VQE, QAOA, and a variational classifier fill that loop with
          three different costs and answer to the same description
          otherwise.
        </Takeaway>

        <Trap
          claim="VQE, QAOA, and variational quantum machine learning are three separate subfields."
          truth="They are three applications of one architecture. Papers and courses often teach them separately because each has its own cost function worth deriving carefully, which the core computation course does too, in their own lessons. That does not make the loop underneath them three different loops."
        />
        </Row>

        <SelfCheck
          question="A colleague describes a new variational algorithm for portfolio optimization: a circuit prepares a state, a measurement estimates expected return and risk, and a classical optimizer adjusts the circuit to trade one against the other. Is this a VQA in the sense of this chapter, and if so, what plays the role of the cost?"
          answer="Yes. The cost is whatever scalar the optimizer is climbing or descending, here some combination of expected return and risk built into a single objective. The fact that it is neither an energy nor a cut count does not matter; the loop is the same loop VQE and QAOA both run."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-ansatz') && (
      <Part
        id="part-ansatz"
        index={2}
        eyebrow="The design surface"
        title="What an ansatz can reach, measured rather than assumed"
        lede="The ansatz decides which states are reachable at all; the optimizer only ever searches inside that set. Whether an entangling gate actually expands that set is a question with a number behind it, not just a plausible sentence."
      >
        <Split lean>
        <Prose>
          <p>
            The VQE lesson already showed one ansatz that cannot reach a given
            ground state at all: <MathText value="R_x(\theta)\lvert 0 \rangle" /> sweeps a circle on
            which an X term never contributes, and no amount of optimizing
            changes that. This chapter asks the same question more generally,
            with no problem in mind at all.
          </p>
          <p>
            Take a bare two-qubit register. Apply random single-qubit
            rotations, and repeat for several layers. Then ask how much of the
            register's Hilbert space the output covers. The Hilbert space is
            the set of every state the register can be in; for two qubits it
            is every normalised combination of |00⟩, |01⟩, |10⟩ and |11⟩.
          </p>
          <p>
            Two families are compared. A product ansatz applies RY and RZ to
            each qubit and nothing else, so the two qubits can never leave a
            product state: one state for the first qubit times one state for
            the second. A hardware-efficient ansatz adds one CZ per layer
            between them, which can entangle them.
          </p>
          <p>
            The measuring stick is fidelity. The fidelity of two states |a⟩
            and |b⟩ is |⟨a|b⟩|^2, a number from 0 to 1 that says how much they
            overlap. Draw two outputs from the same family with independent
            random angles, compute their fidelity, and repeat many times. A
            family that reaches everywhere gives fidelities spread the way
            random states spread them.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Expressibility, how evenly an ansatz family covers the Hilbert
            space, and trainability are separate questions with separate
            evidence. An entangling ansatz measurably reaches further
            across Hilbert space than a product one does, but that gap only
            opens once rotations follow an entangler rather than the other way
            around.
          </Takeaway>
        </Rail>
        </Split>

        <Split lean>
        <Prose>
          <p>
            The natural first guess is that the CZ shows up at once, already
            at one layer. That guess is wrong, and the reason takes three
            steps:
          </p>
          <ol className="va-steps">
            <li>
              At one layer, each entangled output is CZ applied to a product
              output. Both states in a compared pair get the same CZ.
            </li>
            <li>
              A unitary U applied to both states leaves their overlap
              unchanged: ⟨Ua|Ub⟩ = ⟨a|U†U|b⟩ = ⟨a|b⟩, because U†U = I.
            </li>
            <li>
              So every fidelity at one layer is the same as for the product
              family. One CZ with nothing after it cannot move the figure.
            </li>
          </ol>
          <p>
            The difference appears only once a second layer of random
            rotations sits after the entangler. Those rotations act on a state
            that is no longer a product of two independent qubits, so they
            spread it in directions the product family cannot reach.
          </p>
          <p>
            The reference is a Haar-random state. A Haar-random state is drawn
            uniformly from every pure state of the register: no direction in
            the Hilbert space is more likely than any other. For two
            Haar-random states in four dimensions the fidelity has a known
            mean, 1/4, and a known variance, 3/80, with no simulation needed.
          </p>
          <p>
            The entangling family's measured variance settles close to 3/80
            within a few layers. The product family's does not, at any depth
            the figure reaches. More single-qubit rotations with no entangler
            still only ever produce a product state.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="Adding an entangling gate to an ansatz always makes it more expressive."
            truth="Only if something comes after it that the entangling gate has changed the input to. One layer of rotations followed by one entangler and nothing else is exactly as expressive, in the sense this figure measures, as no entangler at all: a fact this chapter's own test suite checks as an exact equality, not an approximation."
          />
        </Rail>
        </Split>

        <Figure
          id="express"
          label="How far each ansatz family actually reaches"
          wide
          caption="Fidelity variance between independently drawn outputs of the same ansatz family, against layer count, next to the exact Haar reference for a two-qubit space. Redraw to see the sampling noise; the gap between the two families does not close."
        >
          <AnsatzExpressibility />
        </Figure>

        <Worked
          title="Why a single CZ cannot move this figure's first data point"
          question="At one layer, the product and entangled families report identical statistics in the figure. Check the three-step argument above on a pair of states: why does it hold for every seed, not only this one?"
          steps={[
            { do: 'Write the entangled family\'s one-layer output as CZ applied to the product family\'s one-layer output, for the same random angles.', why: 'That is how the entangled family is built: the single-qubit rotations first, then the entangler, with nothing after it at depth 1.' },
            { do: 'Fidelity between two states is |⟨a|b⟩|^2, and CZ is unitary, so |⟨CZ a|CZ b⟩|^2 = |⟨a|b⟩|^2 exactly.', why: 'A unitary applied to both sides of an inner product leaves its magnitude unchanged, by definition of unitarity.' },
            { do: 'So every pair drawn from the entangled family at one layer has exactly the same fidelity as the corresponding pair from the product family.', why: 'The pairs differ only by the same fixed CZ applied to both members of each pair, which the previous step showed does nothing to their overlap.' },
          ]}
          answer={<p>The two families' statistics at one layer are identical for every seed, not just this one, because the argument uses no property of the random angles at all. That is why the two families sit at the same point at one layer in the figure, on every redraw.</p>}
        />

        <SelfCheck
          question="Why does the mean pairwise fidelity, rather than the variance, fail to distinguish the product family from the entangled one, even at eight layers?"
          answer="Because the mean of |⟨a|b⟩|^2 over two independent random draws from a product-state ensemble equals the product of each qubit's own mean overlap, and for single-qubit rotations reaching the whole Bloch sphere that per-qubit mean is exactly 1/2. Multiplying two halves gives 1/4, which is also the exact Haar mean for the full four-dimensional space. The two families' means agree by construction, at every depth, which is exactly why the published expressibility measure compares whole distributions rather than a single average."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-plateau') && (
      <Part
        id="part-plateau"
        index={3}
        eyebrow="Where it goes wrong"
        title="The local-observable advantage, and its shelf life"
        lede="The VQE chapter measured one axis of the barren-plateau result: more qubits flattens a global observable's gradient far faster than a local one's. This chapter measures the other axis, and the advice does not survive it unchanged."
      >
        <Split>
        <Prose>
          <p>
            A barren plateau is a region of the cost landscape where the
            gradient's typical size shrinks so fast that no realistic number
            of shots can distinguish it from zero. "Typical size" is measured
            as the variance of one gradient component across random parameter
            settings: a small variance means almost every setting has a slope
            near zero.
          </p>
          <p>
            The VQE lesson's figure grew depth and width together. A global
            observable, one that reads every qubit at once such as Z on every
            qubit multiplied together, lost its gradient far faster than a
            local one that reads a single qubit, such as Z0. The advice that
            follows is real and widely used: keep observables local where the
            problem allows it.
          </p>
          <p>
            That figure never asked what happens to a local observable's
            advantage if the circuit gets deeper while the register stays
            the same size. This one does, holding the width fixed at five
            qubits throughout and sweeping depth from one layer to
            thirty-two, using exactly the same calculation as the VQE
            chapter's figure, with only the quantity being swept
            changed. <LessonLink id="quantum_neural_networks" /> sweeps the
            third axis, qubit number, and adds the theory behind all three.
          </p>
          <p>
            The result is a ratio: the local observable's gradient variance
            divided by the global observable's, at the same depth and width.
            At shallow depth that ratio sits well above one, the local
            advantage in numbers. As depth grows, with the width never
            changing, the ratio falls toward one. The advantage does not
            reverse or turn negative. It erodes, until there is little of it
            left to spend.
          </p>
        </Prose>

        <Figure
          id="plateau"
          label="The local advantage, against depth alone"
          caption="The ratio of a local observable's gradient variance to a global observable's, at a fixed five-qubit width, against circuit depth. A ratio near the dashed line means the local observable's advantage has been spent."
        >
          <PlateauDepth />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          Keeping an observable local helps against barren plateaus, and the
          VQE chapter measured that. It helps less as the circuit gets
          deeper at fixed width, and this chapter measured that too. Neither
          fact contradicts the other; they are about different axes of the
          same problem.
        </Takeaway>

        <Trap
          claim="Once an ansatz is shown to avoid barren plateaus with a local observable, it is safe to make the circuit as deep as hardware allows."
          truth="The local-versus-global gap this chapter's own figure measures narrows as depth grows at fixed width, so a demonstration at one depth does not extend automatically to a much deeper version of the same circuit. Depth has to be re-checked, not assumed inherited from a shallower result."
        />
        </Row>

        <SelfCheck
          question="A paper reports that a local observable avoids barren plateaus for their ansatz, tested at a modest, fixed depth. What does this chapter's figure say to check before trusting that result at ten times the depth?"
          answer="Whether the local-to-global variance ratio has already started falling toward one at the depth actually tested. If it has, the same local observable that looked safe at the shallower depth may offer little protection ten times deeper, on the very same register, since nothing about the register's width changed to explain a difference."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-optimizer') && (
      <Part
        id="part-optimizer"
        index={4}
        eyebrow="The classical half"
        title="The optimizer is not free just because it runs on ordinary hardware"
        lede="Every proposed step in the loop costs at least one circuit evaluation on a real device. Two families of classical optimizer spend that budget differently, and the difference is measurable without any quantum circuit at all."
      >
        <Split>
        <Prose>
          <p>
            A gradient-based optimizer gets an exact direction from the
            parameter-shift rule, the result{' '}
            <LessonLink id="vqe" /> derived. Two circuit evaluations per
            parameter, a quarter turn either side, give the exact slope. As
            that lesson measured, this resists shot noise far better than a
            naive finite difference. <LessonLink id="cirq_and_pennylane" />{' '}
            checks the same rule against an automatic gradient in code.
          </p>
          <p>
            A gradient-free optimizer, in the style of COBYLA or Nelder-Mead,
            computes no slope. It compares several nearby trial points against
            each other and keeps whichever looks best.
          </p>
          <MathText value="\theta_{i+1} \;=\; \theta_i \;-\; \alpha\, \nabla C(\theta_i)" display />
          <p>
            is the whole of what a gradient-based step does once the
            gradient exists. A gradient-free step does something structurally
            different: no direction is ever computed, only a ranking among a
            handful of candidates, so the method is robust to a landscape a
            gradient cannot be trusted on but spends more evaluations per
            step for no reusable direction in return.
          </p>
          <p>
            The figure runs both families on one synthetic cost surface, a
            stand-in for whatever a real device would report. Gradient
            descent always uses the surface's exact gradient, standing in for
            a parameter-shift result assumed already robust to noise. The
            pattern search's trial evaluations carry adjustable shot noise
            instead.
          </p>
          <p>
            At generous shot counts the two methods are close. At a handful
            of shots per trial, the pattern search can rank a worse candidate
            as the better one, and stall or wander before recovering.
            Comparing five noisy numbers is a different task from following
            an exact slope.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="race"
            label="Two ways to spend a circuit-evaluation budget"
            caption="Cost against circuit evaluations spent, for gradient-based descent and a gradient-free pattern search on the same synthetic surface. Drag the shot slider to add noise only to the pattern search's trials."
          >
            <OptimizerRace />
          </Figure>

          <RealWorld title="Why COBYLA is still a common default anyway">
            <p>
              Real VQA cost surfaces are not always as well-behaved as this
              figure's synthetic one, and a landscape with sharp features or
              discontinuities from hardware quirks can make a gradient
              actively misleading even when it is measured exactly. COBYLA and
              Nelder-Mead trade the efficiency this figure measures for
              robustness on exactly that kind of landscape, which is a real
              trade, not a mistake, and is why they remain common defaults on
              noisy hardware despite spending more evaluations per step.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <Row>
        <Takeaway>
          A gradient-based step, fed an exact or parameter-shift gradient,
          spends its evaluations on one clear direction. A gradient-free
          step spends more evaluations per round on a comparison rather than
          a direction, and that comparison degrades measurably as the shot
          count behind each trial shrinks.
        </Takeaway>

        <Trap
          claim="A gradient-free optimizer is the safe, conservative choice because it makes fewer assumptions."
          truth="It makes fewer assumptions about the landscape's shape, which is a real advantage on a landscape a gradient cannot be trusted on. It does not make fewer assumptions about the noise: this chapter's own figure shows its comparisons degrade as shots shrink exactly the way a gradient does, just through a different mechanism."
        />
        </Row>

        <SelfCheck
          question="At zero shot noise, the pattern search in the figure still needs more circuit evaluations than gradient descent to reach the same cost. Why, if noise is not the cause here?"
          answer="Because each pattern-search step spends five evaluations, one at the current point and four trial moves, to decide on a single step with no guaranteed direction, while each gradient-based step spends four evaluations, two per parameter, to obtain an exact slope. The overhead is structural, present even with perfect measurements, and shot noise on top of it only makes the gap worse."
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
        lede="A recap of the chapter in one table. Each row is something the chapter said about the whole family of variational algorithms, next to the result or measurement that supports it."
      >
        <Split>
        <Figure
          id="claims"
          label="The chapter's claims, and their support"
          wide
          caption="One row per claim, in the order the chapter made them. The right-hand column names what each claim rests on: an exact identity, a figure computed on the project's statevector engine, or a stated open question. The last row is the one claim no figure here can settle."
        >
          <VariationalRecap rows={RECAP} />
        </Figure>

        <Rail>
          <Takeaway>
            Every VQA runs the same loop with a different cost. Its ansatz's
            reach and its trainability pull against each other, measurably. Its
            local-observable advantage against barren plateaus is real and
            shrinks with depth. Its classical optimizer spends a circuit budget
            in a way that depends on the method. And no member of the family
            carries a proof of advantage over the best classical alternative.
          </Takeaway>

          <SelfCheck
            question="One sentence: what does this chapter add that the VQE and QAOA lessons, taken together, do not already say?"
            answer="That the two of them are instances of one loop rather than two separate algorithms, and that the loop's own components, the ansatz's reach, its barren-plateau vulnerability, and its classical optimizer, each carry a claim that is true of the whole family and not specific to either algorithm's own worked example."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>VQE and QAOA are not the end of this family, only its two most worked examples. Every open question below is a question about the loop itself, which is why it belongs here rather than at the end of either algorithm's own chapter. Next in the elective is <LessonLink id="hamiltonian_simulation" />, which turns a Hamiltonian's Pauli terms from things to measure into things to exponentiate.</>}
        settled={[
          'Place VQE, QAOA, and a variational classifier into one table, as three costs inside one shared loop.',
          'Show, with an exact result rather than a plausible sentence, why an entangling ansatz measurably reaches further across Hilbert space than a product one.',
          'Show that a local observable\'s advantage against barren plateaus has a shelf life set by circuit depth, not just by qubit count.',
          'Compare a gradient-based and a gradient-free optimizer honestly, in circuit evaluations rather than in iterations, including what shot noise does to each.',
          'Say which claims about the family rest on a measurement, and which are still open questions.',
        ]}
        deferred={[
          {
            k: 'Adaptive and problem-inspired ansätze',
            v: 'Circuits that grow during optimization, or that are built from a specific problem\'s structure the way UCC is built from chemistry and QAOA\'s cost layer is built from a graph, rather than a generic hardware-efficient layer.',
          },
          {
            k: 'Quantum natural gradient and other geometry-aware optimizers',
            v: 'Methods that account for the curvature of the parameter space itself, rather than treating every direction in parameter space as equally costly to move along.',
          },
          {
            k: 'Error mitigation without full error correction',
            v: 'Techniques that reduce the impact of hardware noise on a VQA\'s reported cost without the overhead of a fault-tolerant code, an active and separate research area from anything this chapter measured.',
          },
          {
            k: 'Whether VQAs outlast the NISQ era',
            v: 'This chapter\'s own open question: whether the architecture encodes something worth keeping once fault-tolerant hardware removes the constraint it was built around.',
          },
          {
            k: 'Further reading',
            v: 'Cerezo et al., "Variational quantum algorithms", Nature Reviews Physics 3, 625 (2021); Bharti et al., "Noisy intermediate-scale quantum algorithms", Reviews of Modern Physics 94, 015004 (2022); Lipton and Regan, Introduction to Quantum Algorithms via Linear Algebra, for the textbook algorithms this elective starts from.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

import MathText from '../MathText.jsx'
import SectionRail from '../SectionRail.jsx'
import {
  ChapterRoot,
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
  Row,
} from './Chapter.jsx'
import { chapterPagesFor, partIdsOnPage } from './chapterPages.js'
import VqaLoopTable from './figures/VqaLoopTable.jsx'
import AnsatzExpressibility from './figures/AnsatzExpressibility.jsx'
import PlateauDepth from './figures/PlateauDepth.jsx'
import OptimizerRace from './figures/OptimizerRace.jsx'
import VqaClaimsTable from './figures/VqaClaimsTable.jsx'
import './chapters.css'

/**
 * Variational Quantum Algorithms, the research track's first hand-built
 * chapter.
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

const RECORD = [
  { k: 'Assumes', v: 'The VQE chapter\'s hybrid loop and parameter-shift rule, and the QAOA chapter\'s cost-and-mixer construction' },
  { k: 'Reading', v: 'Five short parts, about 35 minutes, plus the lab' },
  { k: 'Figures', v: '5, all live except the two reference tables' },
  { k: 'Ends with', v: 'A guided lab and this course\'s open research questions' },
]

export default function VariationalQuantumAlgorithmsChapter({ page = 0 }) {
  const pages = chapterPagesFor('variational_quantum_algorithms')
  const current = pages[Math.min(Math.max(page, 0), pages.length - 1)]
  const onPage = partIdsOnPage(current)
  const show = (id) => onPage.has(id)
  const isFirstPage = current === pages[0]
  const isLastPage = current === pages[pages.length - 1]

  const rail = [
    { id: isFirstPage ? 'chapter-open' : 'chapter-page-open', label: isFirstPage ? 'Open' : 'Start' },
    ...current.parts,
    ...(isLastPage
      ? [{ id: 'simulation', label: 'Lab' }, { id: 'open-questions', label: 'Open questions' }]
      : []),
  ]

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && (
        <header className="chapter-page-open" id="chapter-page-open">
          <p className="chapter-page-open-eyebrow">
            Variational Quantum Algorithms · Page {pages.indexOf(current) + 1} of {pages.length}
          </p>
          <h1 className="chapter-page-open-title">{current.title}</h1>
          <p className="chapter-page-open-lede">{current.lede}</p>
        </header>
      )}

      {isFirstPage && (
      <ChapterCover
        eyebrow="Research · Chapter 1"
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
            <li>Separate the claims about VQAs that hold from the ones that only sound like they should.</li>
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
            where O is whatever observable the problem calls for. In VQE's
            chapter, O is a molecular Hamiltonian and the loop minimizes an
            energy. In QAOA's chapter, the quantity read off is a cut count
            and the loop maximizes it. Nothing about the loop's shape changed
            between those two chapters. Only the letter O and the direction
            of the arrow did.
          </p>
          <p>
            A third instance makes the pattern impossible to mistake for a
            coincidence between two algorithms that happen to share an
            author. A variational quantum classifier encodes a data point
            into a circuit, applies trainable rotations, measures a label,
            and compares it against the truth with an ordinary classical
            loss, cross-entropy or squared error. That loss is trained by
            gradient descent exactly the way a classical neural network's
            loss is. The ansatz, the cost, and the objective are all
            different from VQE's and from QAOA's. The loop around them is
            not.
          </p>
        </Prose>

        <Figure
          id="loop"
          label="Four questions, three algorithms"
          caption="Select an algorithm. The same four rows are answered for each: what plays the ansatz, how the cost is read, what the optimizer is doing, and what a finished run hands back."
        >
          <VqaLoopTable />
        </Figure>
        </Split>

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

        <Row>
        <Takeaway>
          A VQA is a loop, not an algorithm: prepare, measure, optimize,
          repeat. VQE, QAOA, and a variational classifier fill that loop with
          three different costs and answer to the same description
          otherwise.
        </Takeaway>

        <Trap
          claim="VQE, QAOA, and variational quantum machine learning are three separate subfields."
          truth="They are three applications of one architecture. Papers and courses often teach them separately because each has its own cost function worth deriving carefully, which this course does too, in their own chapters. That does not make the loop underneath them three different loops."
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
        <Prose>
          <p>
            The VQE chapter already showed one ansatz that cannot reach a
            given ground state at all: Rx(theta)|0&gt; sweeps a circle on
            which an X term never contributes, and no amount of optimizing
            changes that. This chapter's version of the same question is more
            general. Take a bare two-qubit register, apply random single-qubit
            rotations, repeat for several layers, and ask how much of the
            full two-qubit Hilbert space that circuit's output actually
            covers, with no problem in mind at all.
          </p>
          <p>
            Two families are compared. A product ansatz applies RY and RZ to
            each qubit and nothing else, so the two qubits can never leave a
            product state. A hardware-efficient ansatz adds one CZ per layer
            between them. The natural first guess is that the CZ's presence
            should show up immediately, in how much two independently drawn
            output states from the same family tend to overlap. That guess
            is wrong, and the reason it is wrong is worth stating precisely:
            a fixed, unparameterized gate applied identically to two states
            being compared cannot change how much they overlap at all, since
            overlap is invariant under any unitary applied to both sides
            equally. One layer's CZ has nothing yet to correlate.
          </p>
          <p>
            The difference only appears once a second layer of random
            rotations sits after the entangler, acting on a state that is no
            longer a plain product of two independent random qubits. The
            figure's variance, not its mean, is where this shows up: two
            independent Haar-random pure states in a four-dimensional space
            have an exactly known variance of overlap, 3/80, computed with no
            simulation at all, and the entangling family's measured variance
            settles close to that value within a few layers. The product
            family's variance does not, at any depth this figure reaches,
            because composing more single-qubit rotations with no entangler
            still only ever produces a product state.
          </p>
        </Prose>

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
          question="At one layer, the product and entangled families report identical statistics in the figure. Why does that follow from the construction, rather than being a coincidence of the random seed?"
          steps={[
            { do: 'Write the entangled family\'s one-layer output as CZ applied to the product family\'s one-layer output, for the same random angles.', why: 'That is literally how ansatzSteps builds the circuit: the single-qubit rotations first, then the entangler, with nothing after it at depth 1.' },
            { do: 'Fidelity between two states is |<a|b>|^2, and CZ is unitary, so |<CZ a|CZ b>|^2 = |<a|b>|^2 exactly.', why: 'A unitary applied to both sides of an inner product leaves its magnitude unchanged, by definition of unitarity.' },
            { do: 'So every pair drawn from the entangled family at one layer has exactly the same fidelity as the corresponding pair from the product family.', why: 'The pairs differ only by the same fixed CZ applied to both members of each pair, which the previous step showed does nothing to their overlap.' },
          ]}
          answer={<p>The two families' statistics at one layer are identical for every seed, not just this one, because the argument uses no property of the random angles at all. The figure's own test file pins this as an exact check rather than a numerical coincidence.</p>}
        />

        <Row>
        <Takeaway>
          Expressibility and trainability are separate questions with
          separate evidence. An entangling ansatz measurably reaches further
          across Hilbert space than a product one does, but that gap only
          opens once rotations follow an entangler rather than the other way
          around.
        </Takeaway>

        <Trap
          claim="Adding an entangling gate to an ansatz always makes it more expressive."
          truth="Only if something comes after it that the entangling gate has changed the input to. One layer of rotations followed by one entangler and nothing else is exactly as expressive, in the sense this figure measures, as no entangler at all: a fact this chapter's own test suite checks as an exact equality, not an approximation."
        />
        </Row>

        <SelfCheck
          question="Why does the mean pairwise fidelity, rather than the variance, fail to distinguish the product family from the entangled one, even at eight layers?"
          answer="Because the mean of |<a|b>|^2 over two independent random draws from a product-state ensemble equals the product of each qubit's own mean overlap, and for single-qubit rotations reaching the whole Bloch sphere that per-qubit mean is exactly 1/2. Multiplying two halves gives 1/4, which is also the exact Haar mean for the full four-dimensional space. The two families' means agree by construction, at every depth, which is exactly why the published expressibility measure compares whole distributions rather than a single average."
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
        <Prose>
          <p>
            A barren plateau is a region of the cost landscape where the
            gradient's typical size shrinks so fast that no realistic number
            of shots can distinguish it from zero. The VQE chapter's own
            figure demonstrated this by holding depth equal to width and
            growing both together: a global observable, one that reads every
            qubit at once, loses its gradient far faster than a local one
            that reads a single qubit. The advice that follows is real and
            widely used: keep observables local where the problem allows it.
          </p>
          <p>
            That figure never asked what happens to a local observable's
            advantage if the circuit gets deeper while the register stays
            the same size. This one does, holding the width fixed at five
            qubits throughout and sweeping depth from one layer to
            thirty-two, using the identical `plateauPoint` function the VQE
            chapter's figure calls, with only which argument is varied
            changed.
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
            parameter-shift rule, chapter 13's own result: two circuit
            evaluations per parameter, a quarter turn either side, give the
            exact slope with no approximation and, as that chapter measured,
            far better resistance to shot noise than a naive finite
            difference. A gradient-free optimizer, in the style of COBYLA or
            Nelder-Mead, has no such rule available on an arbitrary cost
            landscape. It instead compares several nearby trial points
            against each other and keeps whichever looks best.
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
            The figure runs both families on an identical synthetic cost
            surface, not a real ansatz's expectation value, standing in for
            whatever a real device would report. Gradient descent always
            uses the surface's exact gradient, a stand-in for a
            parameter-shift result assumed already robust to noise. The
            pattern search's trial evaluations carry adjustable shot noise
            instead. At generous shot counts the two methods are close. At a
            handful of shots per trial, the pattern search can rank a worse
            candidate as the better one and stall or wander before
            recovering, purely because comparing five noisy numbers is a
            different kind of task from following an exact slope.
          </p>
        </Prose>

        <Figure
          id="race"
          label="Two ways to spend a circuit-evaluation budget"
          caption="Cost against circuit evaluations spent, for gradient-based descent and a gradient-free pattern search on the same synthetic surface. Drag the shot slider to add noise only to the pattern search's trials."
        >
          <OptimizerRace />
        </Figure>
        </Split>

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
        title="What holds across the family, and what only sounds like it should"
        lede="VQAs are easy to oversell in a specific direction, because the loop is simple to describe and the failure modes are not. Here are the sentences a short account tends to produce, next to what this chapter and its two neighbors actually established."
      >
        <Figure
          id="claims"
          label="Six claims about the family, and whether they hold"
          wide
          caption="Each row is a sentence a reader might repeat after a short account of VQAs. Select one for the reason it holds or fails. The panel underneath is the ordinary reference summary."
        >
          <VqaClaimsTable />
        </Figure>

        <Row cols={2}>
        <Trap
          claim="Fault-tolerant quantum computers will make VQAs obsolete."
          truth="They will remove the specific constraint VQAs are built around: short circuits, tolerant of noise, needing no error correction. Whether the architecture still encodes something worth keeping once that constraint is gone, an inductive bias from the problem's structure baked into the ansatz, is one of the field's genuinely open questions, not a settled fact either way."
        />

        <Trap
          claim="Barren plateaus are a solved problem, since local observables and shallow circuits avoid them."
          truth="Those two mitigations are real and this chapter measured both of them, along with the fact that the local-observable advantage itself erodes with depth at fixed width. A mitigation with known limits is not the same claim as a solved problem, and the field still treats it as open."
        />
        </Row>

        <Takeaway>
          Every VQA runs the same loop with a different cost. Its ansatz's
          reach and its trainability pull against each other, measurably.
          Its local-observable advantage against barren plateaus is real and
          has a shelf life set by depth. Its classical optimizer is not a
          free afterthought: the two common families spend a circuit budget
          in genuinely different ways. And no member of the family carries a
          proof of advantage over the best classical alternative, which is
          the one sentence worth keeping if none of the others are.
        </Takeaway>

        <SelfCheck
          question="One sentence: what does this chapter add that the VQE and QAOA chapters, taken together, do not already say?"
          answer="That the two of them are instances of one loop rather than two separate algorithms, and that the loop's own components, the ansatz's reach, its barren-plateau vulnerability, and its classical optimizer, each carry a claim that is true of the whole family and not specific to either algorithm's own worked example."
        />
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="End of research chapter 1"
        lede="VQE and QAOA are not the end of this family, only its two most worked examples. Every open question below is a question about the loop itself, which is why it belongs here rather than at the end of either algorithm's own chapter."
        settled={[
          'Place VQE, QAOA, and a variational classifier into one table, as three costs inside one shared loop.',
          'Show, with an exact result rather than a plausible sentence, why an entangling ansatz measurably reaches further across Hilbert space than a product one.',
          'Show that a local observable\'s advantage against barren plateaus has a shelf life set by circuit depth, not just by qubit count.',
          'Compare a gradient-based and a gradient-free optimizer honestly, in circuit evaluations rather than in iterations, including what shot noise does to each.',
          'Separate the claims about VQAs that hold from the ones that only sound like they should.',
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
        ]}
      />
      )}
    </ChapterRoot>
  )
}

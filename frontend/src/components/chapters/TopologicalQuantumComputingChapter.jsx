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
import TqcKitaevChain from './figures/TqcKitaevChain.jsx'
import TqcFusionSpace from './figures/TqcFusionSpace.jsx'
import TqcBraidGates from './figures/TqcBraidGates.jsx'
import TqcBraidReach from './figures/TqcBraidReach.jsx'
import TqcProtection from './figures/TqcProtection.jsx'
import TqcClaimsTable from './figures/TqcClaimsTable.jsx'
import './chapters.css'

/**
 * Topological Quantum Computing, the research track's third hand-built
 * chapter.
 *
 * The Surface Code chapter answered the error problem with software: take
 * ordinary noisy qubits, spend a lot of them, and buy an error rate that
 * falls with the code distance. This chapter is about the other answer,
 * which is to ask the hardware to be robust before any code runs on it. That
 * is a genuinely different proposal and it deserves to be judged on its own
 * numbers rather than on the word "topological", which is why every figure
 * here computes something that can come out unfavourably and sometimes does.
 *
 * Five computed figures, none of them a circuit, because a topological qubit
 * is not one:
 *
 *  - The Kitaev chain, diagonalized exactly, so the exponential protection is
 *    a measured slope rather than a claim. Its own test checks the slope
 *    against the analytic value mu / 2t per site.
 *  - The fusion space, counted exactly, which is the honest answer to "where
 *    is the qubit" and the one claim in the closing table that holds.
 *  - A braid the reader builds by hand, with the gate it performs shown
 *    beside it.
 *  - The reachable set: exactly 24 gates for Ising braiding, saturating at
 *    braid length four, against a Fibonacci curve that is still falling when
 *    the search runs out. That single figure is the whole universality
 *    question, measured once by one function on one set of targets.
 *  - The thermal floor, which is the error channel the phrase "topological
 *    protection" is most often taken to rule out and does not.
 *
 * See figures/topological.js and figures/topological.test.js, which pin the
 * splitting decay, the fusion counts, the group order and the two
 * approximation curves.
 *
 * Voice: as the rest of the course. Short sentences, plain words, no em
 * dashes anywhere a reader sees.
 */

const FIGURES = ['chain', 'fusion', 'braid', 'reach', 'protect', 'claims']

const RECORD = [
  { k: 'Assumes', v: 'The Surface Code chapter\'s picture of what error correction costs, and the idea of a code distance' },
  { k: 'Reading', v: 'Six short parts, about 40 minutes, plus the lab' },
  { k: 'Figures', v: '6, five of them computed live from exact diagonalization and exact group closure' },
  { k: 'Ends with', v: 'A guided lab and this course\'s open research questions' },
]

export default function TopologicalQuantumComputingChapter({ page = 0 }) {
  const pages = chapterPagesFor('topological_quantum_computing')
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
            Topological Quantum Computing · Page {pages.indexOf(current) + 1} of {pages.length}
          </p>
          <h1 className="chapter-page-open-title">{current.title}</h1>
          <p className="chapter-page-open-lede">{current.lede}</p>
        </header>
      )}

      {isFirstPage && (
      <ChapterCover
        eyebrow="Research · Chapter 3"
        title="Topological Quantum Computing"
        lede="Every other approach in this course fights noise after the fact, with a code. This one proposes to build hardware in which the noise has nothing local to grab hold of, so that most of the fight is over before any code runs. It is a real proposal with real numbers, and this chapter measures them."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say where a Majorana zero mode comes from, and read the exponential protection off an exact spectrum rather than off a slogan.</li>
            <li>Say where a topological qubit is stored, and why measuring one anyon returns nothing about it.</li>
            <li>Read a braid as a gate, and explain why slowing it down or wobbling the path changes nothing.</li>
            <li>State exactly how many gates braiding Ising anyons can reach, and why that number settles the universality question on its own.</li>
            <li>Name the error channel that topological protection does not touch, and say what sets its size.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-chain') && (
      <Part
        id="part-chain"
        index={1}
        eyebrow="The proposal"
        title="Split one qubit into two halves and put them far apart"
        lede="The surface code buys a low error rate by spending qubits on a code. This chapter's proposal is to buy it from the material instead, and the Kitaev chain is the simplest system where you can watch that actually happen."
      >
        <Prose>
          <p>
            Here is the difficulty every approach in this course has been
            answering. A qubit stored in one place can be read by anything
            that touches that place. A stray field, a phonon, a passing
            photon: each of them couples to the thing holding the state, and
            each of them therefore carries information about it away.
          </p>
          <p>
            The surface code answered this by spreading one logical qubit
            across many physical ones, so that no local disturbance touches
            enough of them to matter. Topological quantum computing proposes
            the same trick one level lower down, in the material itself.
          </p>
          <p>
            The system to look for is one whose ground state is degenerate,
            meaning it has two states of exactly the same energy. That gives
            you somewhere to put a qubit. The second requirement is the one
            that does the work: those two states must differ only in a
            property that no local measurement can read. A disturbance that
            touches one place then has nothing to couple to, and the qubit
            survives with no code running at all.
          </p>
          <p>
            The Kitaev chain is the simplest system where this happens, and it
            is simple enough to diagonalize exactly. It is a one dimensional
            wire of sites that electrons hop along, with a superconducting
            pairing term. It has three numbers: the hopping t, the pairing
            delta, and the chemical potential mu, which sets how much it costs
            to put an electron on a site.
          </p>
          <MathText value="H \;=\; -\mu\sum_j c_j^\dagger c_j \;-\; t\sum_j \bigl(c_j^\dagger c_{j+1} + \text{h.c.}\bigr) \;+\; \Delta\sum_j \bigl(c_j c_{j+1} + \text{h.c.}\bigr)" display />
          <p>
            Read the operators as bookkeeping. Here <MathText value="c_j^\dagger" /> puts an
            electron on site j and <MathText value="c_j" /> takes one off, so the first
            term charges you mu per electron, the second lets an electron
            move to the next site, and the third creates or removes a pair on
            neighbouring sites. The abbreviation h.c. stands for the Hermitian
            conjugate of the term beside it, which is what makes the energy
            real.
          </p>
          <p>
            The useful move is to split each electron into two halves. Every
            fermion operator can be written as a sum of two Hermitian pieces,
            called Majorana operators, and doing that here rewrites the wire
            as a chain of 2N halves rather than N electrons. Whenever the
            chemical potential is small enough, meaning
            {' '}<MathText value="|\mu| < 2t" />, the Hamiltonian pairs up the halves of
            neighbouring sites and leaves one half at each end of the wire
            with nothing to pair with. That range of mu is called the
            topological phase, and the two leftover halves are the Majorana
            zero modes. Together they carry one fermionic state, so together
            they are one qubit, and neither of them is that qubit on its own.
          </p>
          <p>
            The energy difference between the qubit{"'"}s two states is called
            the splitting. If the two end modes were exactly decoupled it
            would be exactly zero. In a finite wire they are not exactly
            decoupled, because each one has a tail that reaches into the wire,
            and the tails overlap. So the splitting is small, and how small is
            a question with an exact answer.
          </p>
          <p>
            The figure below diagonalizes the chain and plots that splitting
            against the length of the wire. Before you read it, decide what
            you expect: if the protection comes from two tails failing to
            meet, what should a longer wire do to the splitting, and what
            should happen once mu is pushed past 2t?
          </p>
        </Prose>

        <Figure
          id="chain"
          label="The splitting, against the length of the wire"
          wide
          caption="The energy difference between the two ground states of a Kitaev chain, computed by exact diagonalization, against the number of sites. The vertical scale is logarithmic, so an exponential decay appears as a straight line."
        >
          <TqcKitaevChain />
        </Figure>

        <Worked
          title="Why the protection is exponential rather than merely good"
          question="Inside the topological phase, each extra site multiplies the splitting by mu / 2t. Where does that factor come from, and what does it mean for a wire twice as long?"
          steps={[
            { do: 'Write down what the splitting measures: the overlap between the two end modes. Each mode is localised at one end and decays into the wire.', why: 'Two modes with no overlap have no matrix element connecting them, so the two states they define have exactly the same energy. The splitting is nothing other than that overlap.' },
            { do: 'For this chain with delta = t, the mode\'s amplitude falls by a factor mu / 2t per site as it reaches inward.', why: 'That factor comes out of the Hamiltonian, not out of a fit. At mu = 0 it is zero, so the mode does not reach in at all, and at mu = 2t it is one, so the mode does not decay and the phase ends.' },
            { do: 'The overlap between two modes at opposite ends of an N-site wire is therefore that factor to the power N.', why: 'One mode has to reach the whole way across to meet the other. The exponent is the length, which is what makes this exponential rather than a power law.' },
          ]}
          answer={<p>Doubling the length roughly squares the splitting. Set the figure to mu = 0.8, where the factor is 0.4 per site. A 9-site wire splits by about 4 in ten thousand of the hopping energy. A 17-site wire, eight sites longer, splits by about 3 in ten million, which is the first number multiplied by 0.4 eight times over. Compare this to the surface code, where halving the error rate meant adding qubits to the patch and running a decoder every cycle. Here it means growing the wire, and nothing runs at all.</p>}
        />

        <Row>
        <Takeaway>
          The two states of a topological qubit differ in energy by an amount
          that falls exponentially with the length of the wire. That is the
          proposal in one sentence: protection bought from the material, in a
          physical length, with no code and no decoder.
        </Takeaway>

        <Trap
          claim="A topological qubit is protected because its state is spread out, so noise cannot reach all of it."
          truth="Being spread out is not enough on its own, and the figure shows why: outside the topological phase the state is still spread over the same wire and the splitting is flat and large. What matters is that the two states of the qubit differ only in a property that no local operator measures. That property is the fermion parity shared between the two end modes, and it exists in one phase and not the other."
        />
        </Row>

        <SelfCheck
          question="Set the figure to mu = 3, outside the topological phase. The splitting is now large and it barely changes with length. What has actually changed about the wire?"
          answer="The two unpaired end modes are gone. At mu = 3 the Hamiltonian pairs each site's two halves with each other rather than with the neighbours, so nothing is left over at the ends and there is no protected pair of states. What the figure calls the splitting is then just the energy of the lowest ordinary excitation, and that energy has no reason to care how long the wire is, which is exactly why the line is flat."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-fusion') && (
      <Part
        id="part-fusion"
        index={2}
        eyebrow="Where the qubit is"
        title="The state is in the fusion space, and no single anyon knows it"
        lede="Two end modes carry one qubit between them. The general version of that statement is the fusion space, and its dimension is the cleanest way to see that the storage really is non-local."
      >
        <Split>
        <Prose>
          <p>
            Step up from the wire to the general picture. In two dimensions,
            some materials support excitations that are neither bosons nor
            fermions. Exchange two of them and the state does not simply come
            back with a plus or a minus sign in front. These are anyons, and
            the ones this chapter needs are the non-abelian ones, where
            exchanging two of them applies a matrix to the state rather than a
            phase.
          </p>
          <p>
            Every anyon model comes with fusion rules, which say what you get
            when two anyons are brought together. This chapter uses two
            models. The Ising model has an anyon called sigma: two sigmas fuse
            either to the vacuum, written 1, meaning nothing is left behind,
            or to a fermion, written psi. The Fibonacci model has one
            non-trivial anyon called tau, and two taus fuse either to the
            vacuum or to another tau.
          </p>
          <MathText value="\sigma \times \sigma \;=\; 1 + \psi, \qquad \tau \times \tau \;=\; 1 + \tau" display />
          <p>
            Both rules share the feature that matters here: the right hand
            side has more than one term. Two anyons brought together do not
            have a determined outcome. Which outcome they have is a real,
            physical property of the pair, and it is the property the qubit is
            stored in.
          </p>
          <p>
            The space of consistent assignments of those outcomes is called
            the fusion space, and its dimension is a plain counting problem.
            The important part is what that count is a property of. It is a
            property of the whole collection of anyons. There is no way to
            divide it up and say that this anyon holds this much of it.
          </p>
        </Prose>

        <Figure
          id="fusion"
          label="How many states a set of anyons shares"
          caption="The dimension of the fusion space against the number of anyons, for the Ising and Fibonacci models. Both give exactly two states for four anyons, which is one qubit."
        >
          <TqcFusionSpace />
        </Figure>
        </Split>

        <RealWorld title="Reading this back onto the wire">
          <p>
            The Majorana zero modes at the ends of a Kitaev chain are Ising
            anyons, seen in one dimension. Four of them, meaning two wires,
            share exactly two states, which is the one qubit the previous
            part measured the splitting of. The two states differ in how the
            fermion parity is divided between the two pairs, and that is a
            property of the four modes together. Measuring the occupancy at
            one end of one wire returns a random answer that says nothing
            about which of the two states the set is in.
          </p>
        </RealWorld>

        <Row>
        <Takeaway>
          Four anyons share exactly two states, so four anyons are one qubit.
          The qubit is which of the two allowed fusion outcomes the set is in,
          not a property of any anyon in it. This is the claim that survives
          the closing table intact, and it is the reason the field exists.
        </Takeaway>

        <Trap
          claim="Each anyon carries a piece of the qubit, so you need to disturb several of them to corrupt it."
          truth="No anyon carries any piece of it. The dimension of a fusion space is not a whole number per anyon: it grows by 1.414 per Ising anyon and by 1.618 per Fibonacci one, which is a strong hint that the count cannot be divided up per particle at all. That is what makes a local operator useless against it, and it is a stronger statement than spreading the state out."
        />
        </Row>

        <SelfCheck
          question="Six sigma anyons give four states. How many qubits is that, and where did the extra one come from compared to four anyons?"
          answer="Four states is two qubits. The extra qubit came from the extra pair of anyons: every additional pair of sigma anyons doubles the fusion space, because it adds one more undetermined fusion outcome to the list. Notice the qubit count is a property of how many anyons are present, not of how far apart they are, and that the space still cannot be assigned to individual particles."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-braid') && (
      <Part
        id="part-braid"
        index={3}
        eyebrow="Where the gate is"
        title="A gate is a path, and the path is the only thing that matters"
        lede="Moving one anyon around another applies a matrix to the fusion space. Which matrix is decided by the topology of the path and by nothing else, which is a genuinely different kind of gate from every other one in this course."
      >
        <Prose>
          <p>
            Every other gate in this course is a pulse. It has a duration, an
            amplitude and a shape, and if any of those is wrong the gate is
            wrong. That is why calibration exists, and it is where a large
            share of the physical error rate comes from.
          </p>
          <p>
            A braid is not a pulse. Take two anyons and move one around the
            other, ending with them back in their original positions. The
            state does not come back to where it started. It has been acted on
            by a matrix, decided by the fusion space and by which strand went
            around which. Do it slowly or quickly, along a wide arc or a
            narrow one: the matrix is the same, because the only thing that
            changed is which paths crossed, and that is a topological property
            of the whole motion rather than a detail of it.
          </p>
          <p>
            Drawing the anyons as worldlines running through time makes this
            concrete. Three anyons, three lines, and a crossing wherever two of
            them are exchanged. The picture is the program. Below, each
            crossing is a click, and the matrix beside it is what the braid
            performs on the qubit those anyons hold.
          </p>
          <p>
            Build a short braid before reading on. Press cross 1 over 2 twice,
            which is the crossing this chapter calls b1, and read the gate it
            names. Then clear it and press cross 1 over 2 once followed by
            cross 2 over 3. Two crossings is enough to show that the order of
            the crossings changes the gate, which is the whole reason a braid
            can carry a computation at all.
          </p>
        </Prose>

        <Figure
          id="braid"
          label="Build a braid, read the gate"
          wide
          caption="Three anyon worldlines. Each crossing exchanges two neighbours, and the panel below shows the exact matrix the whole braid applies to the qubit. Deform the paths however you like: only the crossings count."
        >
          <TqcBraidGates />
        </Figure>

        <Row>
        <Takeaway>
          A braid gate has no parameter to calibrate. The only thing that
          determines it is which strands crossed, so timing error, amplitude
          error and pulse distortion, three of the largest error sources in
          every other platform in this course, have nothing to act on.
        </Takeaway>

        <Trap
          claim="Because braid gates are topologically protected, a topological quantum computer has no gate errors."
          truth="It has no error from getting the path slightly wrong, which is a real and large class of error to be rid of. It still has error from anything that changes the fusion outcomes, from moving anyons close enough that their fusion becomes energetically relevant, and from the thermal channel part five measures. Protection removes a category of error, not the concept."
        />
        </Row>

        <SelfCheck
          question="Press cross 1 over 2 four times, which is the braid b1, b1, b1, b1. The figure reports the identity. Why is that a statement about the anyon model rather than about the drawing?"
          answer="Four exchanges of the same pair is a braid that can be continuously undone in three dimensions but not in two, so nothing about the picture forces the answer to be the identity. It comes out that way because of the Ising model's own exchange phases: each exchange turns one fusion channel by a quarter turn and the other by a quarter turn the opposite way, so after four of them one channel has picked up minus one and so has the other. The two minus signs are the same number, which makes the result an overall phase, and an overall phase is not observable. So the gate is the identity. A different anyon model gives a different answer to the same picture, which is exactly what the next part uses."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-reach') && (
      <Part
        id="part-reach"
        index={4}
        eyebrow="The catch"
        title="Braiding Ising anyons reaches exactly 24 gates, and then stops"
        lede="The universality question has a numerical answer for these models, and it is not a close call. One of them can compute anything by braiding alone. The one that hardware is actually chasing cannot."
      >
        <Prose>
          <p>
            A quantum computer needs a universal gate set: one that can
            approximate any operation to any accuracy. The natural question is
            whether braiding gives one, and it is a question that can be
            settled by direct computation rather than by argument.
          </p>
          <p>
            Take the braid generators for one qubit, apply them in every
            combination, and count how many genuinely different gates come
            out. Two gates that differ only by an overall phase are the same
            gate, since no measurement can tell them apart, so the count is
            taken modulo that phase. For Ising anyons the count is 24, and it
            is reached by braids of four crossings. Every longer braid, of any
            length whatsoever, lands on one of those same 24.
          </p>
          <p>
            Twenty four is exactly the single-qubit Clifford group, the same
            set the error correction chapters kept running into: the
            Hadamard, the phase gate, the Paulis and their products. It is a
            useful set and it is not a universal one. The T gate, the smallest
            step outside it, is unreachable, and not by a little.
          </p>
          <p>
            To say how far it misses by, fix what distance means. Two gates
            here are scored on a scale where 0 means they are the same gate,
            allowing for an overall phase no measurement can see, and 1 means
            they are as different as two gates get. On that scale the closest
            any Ising braid gets to T is 0.2759. The number does not improve
            with braid length, because there is nothing left to improve.
          </p>
          <p>
            Fibonacci anyons are the other case. Their braid group is dense in
            the space of one-qubit gates, meaning that for any target and any
            accuracy there is some braid that reaches it. The figure runs the
            identical search against both models on the identical targets, so
            the difference between the two lines is a measurement.
          </p>
        </Prose>

        <Figure
          id="reach"
          label="What a longer braid buys, in each model"
          wide
          caption="Average distance from the best available braid to a randomly chosen target gate, against braid length, for both anyon models. The Ising line stops improving at four crossings. The Fibonacci line is still falling when the search ends."
        >
          <TqcBraidReach />
        </Figure>

        <Worked
          title="Why a finite gate set cannot be fixed by trying harder"
          question="Ising braiding gives 24 gates. Why does no amount of extra braid length ever get closer to the T gate than 0.2759?"
          steps={[
            { do: 'Note that the set of reachable gates is closed under composition: a braid followed by a braid is a braid.', why: 'So the reachable set is a group, and a group that stops growing has stopped growing for good. Nothing outside it is one more crossing away.' },
            { do: 'Count the group. The closure terminates at 24 elements, with no new element appearing past braid length four.', why: 'This is a finite computation with a definite answer, not a sampling result. The figure runs it to length ten and the count never moves off 24.' },
            { do: 'Measure the distance from each of those 24 gates to T and take the smallest.', why: 'Since every braid is one of those 24, that smallest distance is the closest any braid of any length ever gets. It comes out at 0.2759.' },
          ]}
          answer={<p>The gap is not a convergence problem, it is a counting one. A set with 24 elements in it cannot come arbitrarily close to a point outside it, in the way a dense set can. This is the same reason the surface code needs magic state distillation: braiding, like transversal Clifford operations on the surface code, gives a Clifford set and stops there.</p>}
        />

        <Row cols={2}>
        <Takeaway>
          Braiding Ising anyons, which is what Majorana hardware would give,
          reaches the 24 Clifford gates and no others. Braiding Fibonacci
          anyons is universal on its own. No material hosting Fibonacci anyons
          has been demonstrated, so the practical proposals are the ones that
          need a non-braid gate from somewhere else.
        </Takeaway>

        <Trap
          claim="Non-abelian anyons are what make topological quantum computing universal."
          truth="Non-abelian statistics are necessary, since an abelian anyon only ever contributes a phase and can perform no gate at all. They are not sufficient. Ising anyons are non-abelian and their braiding reaches 24 gates. Which non-abelian model you have decides whether braiding alone is universal, and the two models in this chapter answer that question differently."
        />
        </Row>

        <SelfCheck
          question="A proposal uses Majorana-based qubits and claims a universal gate set. Given this part's result, what must it be doing?"
          answer="It must be supplying the missing gate by something other than braiding. The usual route is magic state distillation, the same technique the surface code chapter needed for the same reason: prepare many noisy copies of a state that enables the non-Clifford gate, and distil a few clean ones. That is an error corrected process with real overhead, so the honest claim is that the braiding part is protected and the rest of the machine is not."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-protect') && (
      <Part
        id="part-protect"
        index={5}
        eyebrow="What it is worth"
        title="Exponential protection, down to a floor set by the temperature"
        lede="The splitting falls off with length as fast as anyone could want. It is not the only error channel, and the other one does not care how long the wire is."
      >
        <Split lean>
        <Prose>
          <p>
            Part one measured a real result: make the wire longer and the
            splitting falls exponentially. It is worth being precise about
            what that result does and does not cover, because the phrase
            "topologically protected" is usually taken to cover more.
          </p>
          <p>
            The protection is a statement about operators that act locally
            inside the ground space. It says nothing about processes that
            leave the ground space entirely. The main such process is thermal:
            a quasiparticle is excited above the gap, wanders into the wire,
            and changes its fermion parity. That is exactly the quantity the
            qubit is stored in, so the qubit is gone. Nothing about the
            topology forbids it. What sets its rate is the ordinary Boltzmann
            factor for paying the gap.
          </p>
          <MathText value="\varepsilon_{\text{total}} \;\approx\; \underbrace{e^{-L/\xi}}_{\text{splitting}} \;+\; \underbrace{e^{-\Delta/k_B T}}_{\text{thermal}}" display />
          <p>
            The first term is the splitting part one measured, written the
            usual way. L is the length of the wire and xi is the distance a
            zero mode reaches into it, so the two are the same statement:
            falling by mu / 2t per site is falling by e to the minus one over
            xi per site. The second term is what temperature costs. Here
            delta is the bulk gap, meaning the energy it takes to create one
            quasiparticle, which is not the same delta as the pairing term in
            part one, and T is the temperature. Length does not appear in this
            term anywhere.
          </p>
        </Prose>

        <Figure
          id="protect"
          label="Two error channels, one axis"
          caption="The splitting and the thermal floor for the same wire, against length, at a chosen temperature. Past the crossing point, extra length changes nothing."
        >
          <TqcProtection />
        </Figure>
        </Split>

        <RealWorld title="What this means for a real device">
          <p>
            It means a topological qubit has an optimal size, which is a
            surprising thing for an exponentially protected object to have.
            Build it shorter than the crossing point and you are wasting the
            protection you paid for. Build it longer and you are spending
            material on a channel that no longer limits you. Where the
            crossing sits depends on the gap and the temperature, which is why
            proposals for this hardware quote a gap in kelvin and an operating
            temperature well below it, and why raising the gap is as much of a
            research goal as making the wires cleaner.
          </p>
        </RealWorld>

        <Row>
        <Takeaway>
          Topological protection suppresses one error channel exponentially in
          a physical length. It leaves a second channel untouched, whose size
          is set by the gap and the temperature. The total error is whichever
          of the two is larger, which past a certain length is always the
          second one.
        </Takeaway>

        <Trap
          claim="Topological qubits do not need error correction, since the hardware already protects them."
          truth="They need less of it, which is the actual and substantial claim. The error rate is suppressed exponentially in a length rather than in a code distance, so the overhead per logical qubit is far lower. It is not zero: the thermal floor is real, and braiding does not give a universal gate set, so a working machine still needs error corrected magic states for the missing gate. A topological qubit is a better physical qubit, not a logical one."
        />
        </Row>

        <SelfCheck
          question="A team doubles the length of its wires and measures no improvement in coherence time. Give the two explanations this chapter supports, and how to tell them apart."
          answer="Either the device is already past the thermal crossing, so the splitting was not what limited it, or the wire is not in the topological phase at all, in which case the splitting never depended on length in the first place. Cooling the device tells them apart: past the crossing, colder lowers the floor and the longer wire starts to help. In the trivial phase, colder changes nothing about the flat line part one showed, because there is no protected pair of end modes to separate."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-verdict') && (
      <Part
        id="part-verdict"
        index={6}
        eyebrow="The chapter on one page"
        title="What holds about topological quantum computing, and what only sounds like it should"
        lede="This subject invites a particular kind of overstatement, because the word topological reads as cannot go wrong. Here are the sentences a short account tends to produce, next to what this chapter measured."
      >
        <Figure
          id="claims"
          label="Five claims about topological qubits, and whether they hold"
          wide
          caption="Each row is a sentence a reader might repeat after a short account of the field. Select one for the reason it holds or fails. The panel underneath is the ordinary reference summary."
        >
          <TqcClaimsTable />
        </Figure>

        <Row cols={2}>
        <Trap
          claim="Topological quantum computing has been demonstrated; Majorana qubits exist in laboratories today."
          truth="Signatures consistent with Majorana zero modes have been reported in semiconductor nanowires for over a decade, and several have turned out to have ordinary explanations. One prominent 2018 paper was retracted in 2021. No experiment has yet demonstrated a computation carried out by braiding non-abelian anyons in a topological material, and the strongest current claims remain contested within the field."
        />

        <Trap
          claim="The braiding statistics of non-abelian anyons have never been seen at all, so this is pure theory."
          truth="They have been produced, on ordinary quantum processors. Superconducting and trapped-ion devices have been used to prepare states with the right topological order and to measure non-abelian braiding statistics directly. That is a genuine and useful result, and it is a simulation of the anyons on error prone hardware rather than a topological qubit, so it does not carry the protection this chapter is about."
        />
        </Row>

        <Takeaway>
          A topological qubit stores its state in the fusion space of several
          anyons, where no local measurement can read it and no local
          disturbance can corrupt it. The protection is exponential in a
          physical length, which is a genuinely lower overhead than a code
          distance, and it is bounded below by a thermal floor that length
          does not touch. Braiding gives gates with no parameter to
          calibrate, and for the Ising anyons that Majorana hardware would
          supply it gives exactly 24 of them, which is not a universal set.
          The physics is sound and the engineering is unfinished, and both
          halves of that sentence are load bearing.
        </Takeaway>

        <SelfCheck
          question="One sentence: what does a topological qubit actually buy, compared with the surface code?"
          answer="A lower overhead for the same error suppression: the error falls exponentially in a physical length of material rather than in a code distance paid for with many physical qubits and a decoder running every cycle. It does not buy freedom from error correction, since the thermal floor is real and braiding Ising anyons is not universal, so magic state distillation is still needed for the gate braiding cannot make."
        />
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="End of research chapter 3"
        lede="Topological quantum computing is the least settled subject in this course, and the open questions below are not tidy loose ends. Each one is a question this chapter's own figures ran into directly."
        settled={[
          'Say where a Majorana zero mode comes from, and read the exponential protection off an exact spectrum rather than off a slogan.',
          'Locate the qubit in the fusion space, and say why a measurement of one anyon returns nothing about it.',
          'Read a braid as a gate, and say precisely which classes of error that removes and which it does not.',
          'Settle the universality question by counting: exactly 24 gates from Ising braiding, a dense set from Fibonacci braiding.',
          'Name the thermal floor, and say what sets its height and why length does not.',
        ]}
        deferred={[
          {
            k: 'Whether the materials exist',
            v: 'Every number in this chapter assumes a clean wire in the topological phase. Whether any real material provides one, and how to tell a genuine zero mode from an ordinary state that mimics its signature, is the field\'s central experimental question.',
          },
          {
            k: 'Fibonacci anyons in matter',
            v: 'The universality figure\'s good news comes from a model no material has been shown to host. The nu = 12/5 fractional quantum Hall state is the usual candidate, and it is not established.',
          },
          {
            k: 'Measurement-based topological computing',
            v: 'Several proposals replace physical braiding with sequences of parity measurements that have the same effect. This chapter does not cover the equivalence.',
          },
          {
            k: 'Quasiparticle poisoning rates',
            v: 'The thermal floor here is a Boltzmann factor. Measured poisoning rates in real devices are often far worse than that estimate, for reasons still under investigation.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

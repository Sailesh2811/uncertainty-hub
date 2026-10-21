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
import SurfaceLattice from './figures/SurfaceLattice.jsx'
import SurfacePlaquette from './figures/SurfacePlaquette.jsx'
import SurfaceCheckerboard from './figures/SurfaceCheckerboard.jsx'
import SurfaceSyndrome from './figures/SurfaceSyndrome.jsx'
import SurfaceLogicalOps from './figures/SurfaceLogicalOps.jsx'
import SurfaceDistance from './figures/SurfaceDistance.jsx'
import SurfaceThreshold from './figures/SurfaceThreshold.jsx'
import SurfaceClaimsTable from './figures/SurfaceClaimsTable.jsx'
import './chapters.css'

/**
 * Surface codes, the fourth advanced chapter.
 *
 * The QEC chapter left a specific debt. Its three qubit codes each catch one
 * kind of error and are blind to the other, and the code that catches both,
 * Shor's nine qubits, does it with a check that reaches across the entire
 * register. That is fine for nine qubits and impossible to wire for the
 * thousands a real fault tolerant machine needs, because a check spanning
 * the whole chip needs a gate between qubits that are nowhere near each
 * other. This chapter is the code built to fix that: every check stays
 * local, and the price is paid in qubit count rather than in wiring.
 *
 * One lattice, the smallest interesting one, carries the whole chapter. It
 * is the distance 3 rotated surface code: nine data qubits on a 3 by 3 grid,
 * eight ancillas measuring four X-type and four Z-type checks. Every
 * stabiliser, every syndrome and both logical operators are verified by
 * computation in figures/surfaceCode.js, using the exact commutation rule
 * the QEC chapter's stabiliser part introduced for Shor's code and the
 * Steane and five qubit codes:
 *
 *  - 01 places the obstacle from the QEC chapter's own part 06 in front of
 *    the reader again, this time as a question: what would it take to catch
 *    both errors without Shor's non-local check? The lattice is the answer,
 *    shown before it is explained.
 *  - 02 to 04 build the code up: a plaquette and its circuit, then two
 *    plaquette families side by side and why they never interfere with each
 *    other, then what happens when an actual error is planted and how the
 *    syndrome is read off it.
 *  - 05 and 06 are the two numbers the whole subject is judged by: what a
 *    logical operator is and how short the shortest one can be, and what
 *    that shortest length buys as the patch grows.
 *  - 07 is the honest accounting: a bigger patch only helps below a
 *    threshold error rate, and above it, it actively hurts.
 *  - 08 is the claims table.
 *
 * Voice: as the rest of the course. Short sentences, plain words, no em
 * dashes anywhere a reader sees.
 */

const FIGURES = [
  'lattice', 'plaquette', 'checkerboard', 'syndrome',
  'logical', 'distance', 'threshold', 'claims',
]

const RECORD = [
  { k: 'Assumes', v: 'The quantum error correction chapter: Pauli errors, no-cloning, syndromes, and the stabiliser formalism' },
  { k: 'Reading', v: 'Four short pages, about 50 minutes in total, plus the lab' },
  { k: 'Figures', v: '8, all live, and every syndrome and distance claim is computed rather than drawn' },
  { k: 'Practice', v: 'Worked examples and one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

export default function SurfaceCodeChapter({ page = 0 }) {
  const pages = chapterPagesFor('surface_code')
  const current = pages[Math.min(Math.max(page, 0), pages.length - 1)]
  const onPage = partIdsOnPage(current)
  const show = (id) => onPage.has(id)
  const isFirstPage = current === pages[0]
  const isLastPage = current === pages[pages.length - 1]

  const rail = [
    { id: isFirstPage ? 'chapter-open' : 'chapter-page-open', label: isFirstPage ? 'Open' : 'Start' },
    ...current.parts,
    ...(isLastPage
      ? [{ id: 'simulation', label: 'Lab' }, { id: 'quiz', label: 'Check' }]
      : []),
  ]

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && (
        <header className="chapter-page-open" id="chapter-page-open">
          <p className="chapter-page-open-eyebrow">
            Surface codes · Page {pages.indexOf(current) + 1} of {pages.length}
          </p>
          <h1 className="chapter-page-open-title">{current.title}</h1>
          <p className="chapter-page-open-lede">{current.lede}</p>
        </header>
      )}

      {isFirstPage && (
      <ChapterCover
        eyebrow="Advanced · Chapter 4"
        title="Surface Codes"
        lede="The quantum error correction chapter proved a code can exist that catches both kinds of error. It did not prove one could be built, because Shor's nine qubit code needs a gate between qubits that may sit nowhere near each other on a chip. A surface code catches both errors with checks that never leave their own neighbourhood, which is the property that turned error correction from a theorem into a hardware roadmap."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say why a code with only local checks is a different kind of achievement than a code that merely exists.</li>
            <li>Read a plaquette as a Pauli string and as the small circuit that measures it.</li>
            <li>Explain why X-type and Z-type checks on this lattice never disturb each other.</li>
            <li>Read a planted error's syndrome and say what the pattern of fired checks means.</li>
            <li>Define a logical operator as a string across the lattice, and the code distance as its shortest length.</li>
            <li>Say what a threshold is, and why a bigger patch helps only below it.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-precedent') && (
      <Part
        id="part-precedent"
        index={1}
        eyebrow="The obstacle, again"
        title="A code that catches both errors, without a check that reaches everywhere"
        lede="Shor's code answered the question of whether a complete code exists. It did not answer the question of whether one could be wired. This part is where that second question gets its own picture."
      >
        <Split>
        <Prose>
          <p>
            Recall the shape of the problem from the error correction
            chapter. The three qubit bit flip code catches X and is blind to
            Z. The phase flip code is the mirror image. Shor's code nests one
            inside the other, nine qubits total, and its outer checks compare
            three qubits from each of three separate blocks: a single
            measurement that reaches across the entire register.
          </p>
          <p>
            That reach is fine on paper and expensive in a lab. Building a
            gate between two qubits means routing a wire, or aligning a laser,
            between them, and doing that for every pair a large code's checks
            might need scales badly. A machine with a thousand qubits cannot
            afford checks that might touch any two of them.
          </p>
          <p>
            The surface code is a different answer to the same question: can
            a code catch both kinds of error using only checks between
            qubits that are already next to each other. Lay the qubits on a
            grid, put a check on every small group of neighbours, alternate
            which kind of check sits where, and the answer turns out to be
            yes.
          </p>
          <p>
            The figure is the whole lattice this chapter uses, at its
            smallest interesting size: nine data qubits, the hollow circles,
            and eight ancillas, the small coloured circles that carry the
            checks. Nothing here has been explained yet. Click around it
            first, and the rest of the chapter is naming what is already on
            the screen.
          </p>
        </Prose>

        <Figure
          id="lattice"
          label="The smallest surface code patch"
          caption="Nine data qubits on a grid, eight ancillas reading local checks between them. Click a data qubit to see which checks touch it. None of them is ever more than one step away."
        >
          <SurfaceLattice />
        </Figure>
        </Split>

        <RealWorld title="Why this is the code being built">
          <p>
            Superconducting chips wire each qubit to a handful of physical
            neighbours and no one else. A code whose checks respect that
            layout can be built at the size the hardware actually is. A code
            whose checks do not, however elegant on paper, cannot, which is
            why the surface code, not Shor's, is the one Google and IBM's
            error correction experiments are built around.
          </p>
        </RealWorld>

        <Row>
        <Takeaway>
          Shor's code proved a complete code can exist. The surface code
          answers a stricter question: can one be built using only checks
          between neighbouring qubits. Locality, not qubit count, is the
          reason this is the code on hardware roadmaps.
        </Takeaway>

        <Trap
          claim="Surface codes are a newer, better version of the three qubit code."
          truth="They solve a different problem. The three qubit code is blind to half the possible errors; a surface code is not. What a surface code adds beyond simply seeing both errors, which the Steane and five qubit codes already do, is that every one of its checks stays local, which is the property that makes it buildable at scale."
        />
        </Row>

        <SelfCheck
          question="Shor's code has a check that spans all nine of its qubits. Does the surface code in this chapter have any check that touches more than four data qubits?"
          answer="No. Its largest checks, the four bulk plaquettes, touch exactly four data qubits each, and its boundary checks touch two. That is true at this patch size and stays true as the patch grows: a bigger surface code adds more checks, not bigger ones."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-plaquette') && (
      <Part
        id="part-plaquette"
        index={2}
        eyebrow="The local check"
        title="A plaquette is a Pauli string, and a small circuit"
        lede="Every check on the lattice is written two ways at once: as a stabiliser, in the notation the QEC chapter's part 08 introduced, and as CNOTs into an ancilla. They are the same object."
      >
        <Prose>
          <p>
            A bulk check reads four data qubits, the corners of one small
            square of the grid. Written as a stabiliser it is a length 9
            Pauli string with X or Z on those four positions and I
            everywhere else, exactly the notation the QEC chapter used for
            Shor's eight generators.
          </p>
          <MathText value="S_{\text{Z, top-left}} = Z_0 Z_1 Z_3 Z_4" display />
          <p>
            Written as a circuit it is an ancilla started in |0&gt;, one CNOT
            from each of the four data qubits into it, and a measurement of
            the ancilla alone. For an X-type check the ancilla starts in
            |+&gt; instead and the CNOTs run the other way, control on the
            ancilla, target on the data, which is the standard trick for
            measuring in the X basis without ever rotating the data qubits
            themselves.
          </p>
          <p>
            Boundary checks are the same idea with two data qubits instead of
            four, because there is no qubit on the far side of the edge to
            include. They exist so that every data qubit, including the ones
            on the border of the patch, is read by at least two checks, one
            of each type.
          </p>
        </Prose>

        <Figure
          id="plaquette"
          label="Any one of the eight checks, as a circuit"
          caption="Select a check. The circuit is exact: an ancilla, one CNOT per data qubit the check reads, then a measurement. A bulk check is four gates; a boundary check is two."
        >
          <SurfacePlaquette />
        </Figure>

        <Worked
          title="Reading a stabiliser off the grid"
          question="The bottom-right bulk check reads data qubits 4, 5, 7 and 8, and it is a Z-type check. Write its stabiliser as a length 9 Pauli string, and say what CNOT pattern measures it."
          steps={[
            { do: 'Write I in every position, then Z at positions 4, 5, 7 and 8.', why: 'A stabiliser is a Pauli string with the identity everywhere the check does not read.' },
            { do: 'Result: IIIIZZIZZ.', why: 'Reading positions 0 through 8 left to right, Z lands exactly on the four qubits named.' },
            { do: 'The circuit is an ancilla in |0>, then CNOT from q4, q5, q7 and q8 into it in any order, then measure the ancilla.', why: 'A Z-type check reads parity in the computational basis, which a CNOT into an ancilla started at |0> does directly, with no basis change needed.' },
          ]}
          answer={<p>IIIIZZIZZ, and four CNOTs into one ancilla. This is exactly the four-line entry the figure shows when that check is selected, computed the same way, not typed in separately.</p>}
        />

        <Row>
        <Takeaway>
          A plaquette is a stabiliser and a circuit for the same fact. Bulk
          checks read four data qubits with four CNOTs; boundary checks read
          two with two. Neither ever grows past the size of its own
          neighbourhood.
        </Takeaway>

        <Trap
          claim="An X-type check and a Z-type check need different kinds of hardware."
          truth="They need the same two-qubit gate, a CNOT, arranged differently: ancilla as target for a Z-type check, ancilla as control for an X-type one. A device that can run CNOTs and single qubit rotations can run both families without any new hardware."
        />
        </Row>

        <SelfCheck
          question="Why does a boundary check only need two data qubits instead of four?"
          answer="Because it sits on the edge of the patch, where one side of the small square a bulk check would read falls outside the lattice entirely. There is no qubit there to include, so the check reads the two that exist and stops."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-bothtypes') && (
      <Part
        id="part-bothtypes"
        index={3}
        eyebrow="Two families, one lattice"
        title="Why X-type and Z-type checks never trip over each other"
        lede="Running two different kinds of measurement on overlapping qubits sounds like it should interfere. On this lattice it provably does not, and the reason is the same commutation rule the QEC chapter used for Shor's code."
      >
        <Split>
        <Prose>
          <p>
            Pick any X-type check and any Z-type check on the lattice. Either
            they share no data qubits at all, or they share exactly two. Never
            one, never three. That is not a coincidence of this particular
            patch; it is built in, by placing every bulk check's square so
            that its neighbours overlap it along a full edge, two qubits, or
            not at all.
          </p>
          <p>
            Two Pauli strings commute exactly when the number of positions
            where they differ, and neither is the identity, is even. Sharing
            zero qubits is trivially even. Sharing two qubits, where an X
            check has X and a Z check has Z, is also even: two differing
            positions. So every X-type check and every Z-type check on this
            lattice commutes, and that is exactly the condition for both to
            be measured, in either order or in the same round, without one
            disturbing what the other reads.
          </p>
          <p>
            This is worth pausing on precisely because it is not automatic.
            Two arbitrary families of checks sharing a lattice could easily
            share an odd number of qubits somewhere and stop commuting, which
            would mean the checks fight over the state rather than reading it
            cleanly. The rotated layout is built the way it is specifically
            to keep every overlap even.
          </p>
        </Prose>

        <Figure
          id="checkerboard"
          label="Any X-check against any Z-check"
          caption="Choose one check of each type. The overlap is always 0 or 2 qubits, never 1 or 3, and the figure confirms the two commute every time, computed rather than assumed."
        >
          <SurfaceCheckerboard />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          Any X-type and any Z-type check on this lattice share 0 or 2 data
          qubits, which is always an even overlap, which always commutes.
          Both families can be measured every round without interfering.
        </Takeaway>

        <Trap
          claim="Measuring the Z-type checks first, then the X-type checks, gives a different answer than the other order."
          truth="It does not, because the two families commute. Measuring in either order, or simultaneously as real hardware does, returns the same eight bits. Order would only matter if some pair of checks failed to commute, which none do here."
        />
        </Row>

        <SelfCheck
          question="Two checks on this lattice share exactly one data qubit. Are they necessarily one X-type and one Z-type of the same weight, or could that not happen at all?"
          answer="It cannot happen on this lattice. Every pair of differently typed checks here shares 0 or 2 qubits by construction, so a shared count of exactly 1 never occurs. If it did, that pair would anticommute, and the two checks could not both be trusted to read the state cleanly."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-syndrome') && (
      <Part
        id="part-syndrome"
        index={4}
        eyebrow="Reading the damage"
        title="Planting an error, and watching the syndrome light up"
        lede="A syndrome is a pattern of fired checks, not a name written on the error. Naming the error from the pattern is a separate step, and it gets harder as more than one error lands."
      >
        <Prose>
          <p>
            An X error on one data qubit anticommutes with every Z-type check
            that reads that qubit, and commutes with everything else. So it
            flips exactly the Z-type checks touching its qubit and leaves
            every X-type check silent. A Z error does the mirror image, and a
            Y error, being both at once, flips one check of each type. None
            of this is asserted; it comes from the same commutation rule part
            3 used, run against whatever error is planted.
          </p>
          <p>
            With a single error, the pattern of fired checks names the qubit
            uniquely on this patch, the same property the QEC chapter's three
            qubit code had for its own single-qubit errors. With two errors
            on qubits that are not neighbours, two separated patches of
            checks fire, one per error, and reading which qubit caused which
            patch is direct.
          </p>
          <p>
            The harder case, which this figure lets a reader feel without
            fully solving, is two errors close enough that their fired checks
            overlap or sit near each other. The syndrome by itself does not
            say which of several possible error pairs produced it; it only
            says which checks moved. A decoder's job is to guess the most
            likely explanation, usually the shortest chain of errors
            consistent with the pattern, a process called matching. This
            chapter defines the syndrome precisely and shows what a decoder
            has to work with. It does not build one; part 8 names that as
            what is left for later.
          </p>
        </Prose>

        <Figure
          id="syndrome"
          label="Errors planted, and the checks they move"
          wide
          caption="Click up to two data qubits and choose an error type for each. The fired checks are computed from the same commutation rule as every other figure here. One error names its qubit; two name two separated patches, which is where a real decoder's work begins."
        >
          <SurfaceSyndrome />
        </Figure>

        <Worked
          title="A syndrome by hand, on one error"
          question="An X error lands on data qubit 4, the centre of the patch. Which checks fire?"
          steps={[
            { do: 'List the checks that read qubit 4: the two bulk Z-checks {0,1,3,4} and {4,5,7,8}, and the two bulk X-checks {1,2,4,5} and {3,4,6,7}.', why: 'Qubit 4 sits at the centre, so all four bulk checks touch it; no boundary check does.' },
            { do: 'An X error anticommutes with a Z-type check reading its qubit and commutes with an X-type check reading it.', why: 'X and Z anticommute; X and X commute.' },
            { do: 'So the two Z-type checks fire and the two X-type checks stay silent.', why: 'Direct application of the last step to the four checks listed.' },
          ]}
          answer={<p>Both Z-type bulk checks fire, both X-type bulk checks stay silent. Try it in the figure: selecting X on q4 lights exactly those two checks and no others.</p>}
        />

        <Row>
        <Takeaway>
          A syndrome is which checks fired, computed from commutation. A
          single error's syndrome names its qubit directly on this patch.
          Two errors can produce a syndrome that more than one error pair
          could explain, which is the problem a decoder exists to solve.
        </Takeaway>

        <Trap
          claim="A silent syndrome means no error happened."
          truth="It means no error that this code's checks can see happened. A logical operator, part 5's subject, commutes with every check by construction and leaves the syndrome completely silent while changing the encoded state. Silence is consistent with no damage and with exactly the kind of damage the code cannot detect at all."
        />
        </Row>

        <SelfCheck
          question="A Y error lands on a data qubit that only boundary checks read. How many checks fire, and of what types?"
          answer="Two: the one boundary check of each type that reads that qubit, since every data qubit on this patch is read by exactly one X-type and one Z-type check at minimum, and a Y error moves both types at once. The count is the same as for an interior qubit; only which specific checks fire changes."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-logical') && (
      <Part
        id="part-logical"
        index={5}
        eyebrow="What survives every check"
        title="Logical operators are strings, not single-qubit gates"
        lede="A logical X on this code is not an X gate on one qubit. It is a chain of physical X gates that crosses the lattice and leaves every check exactly as it found it."
      >
        <Split>
        <Prose>
          <p>
            A logical operator has to do two things at once: it must commute
            with every stabiliser, so that applying it never moves a
            syndrome and never looks like an error, and it must not itself be
            a product of stabilisers, so that it actually changes the
            encoded state rather than doing nothing to it.
          </p>
          <p>
            On this lattice, X applied to an entire row of three data qubits
            satisfies both conditions, and so does X on any of the other two
            rows. Z applied to an entire column does the same job for the
            other logical operator. Each of these is checked directly against
            all eight stabilisers, not assumed from the shape of the row.
          </p>
          <p>
            The weight of the shortest such string, 3 on this patch, is the
            code's distance. It is the same [[9,1,3]] Shor's code reached
            with a completely different construction, which is worth sitting
            with: two codes that look nothing alike, built for the same
            reason, landing on the same three numbers.
          </p>
        </Prose>

        <Figure
          id="logical"
          label="Any row, any column"
          caption="Pick logical X or logical Z, then any of the three equally valid rows or columns. Every one commutes with all eight checks and has weight 3, which is the code's distance."
        >
          <SurfaceLogicalOps />
        </Figure>
        </Split>

        <RealWorld title="Why this is called topological">
          <p>
            The three equally good rows for logical X are not a coincidence
            of this small patch; on a larger surface code, a logical operator
            can be any path connecting one edge of the patch to the opposite
            edge, and any two such paths differ by a product of stabilisers.
            What matters is which edges a string connects, a property of the
            patch's shape rather than of any particular qubit, which is the
            sense in which the code is topological.
          </p>
        </RealWorld>

        <Row>
        <Takeaway>
          A logical operator is a string across the lattice that commutes
          with every check and is not itself built from checks. Its shortest
          length is the code distance, 3 on this patch, the same number
          Shor's very different nine qubit construction reached.
        </Takeaway>

        <Trap
          claim="There is exactly one correct logical X operator, and the others are approximations."
          truth="All three rows are exactly, equally correct. They differ from each other by a product of stabilisers, which does nothing to the logical state, so applying any one of them has the identical effect. A decoder that recovers a different row than the one an error actually damaged still succeeds completely."
        />
        </Row>

        <SelfCheck
          question="Why must a logical operator commute with every stabiliser rather than just avoid being one?"
          answer="Because a stabiliser measurement fires on anything it anticommutes with. If a logical operator anticommuted with some check, applying it would move that check's reading, and the operation would look identical to an error rather than a controlled logical gate. Commuting with every check is what makes it invisible to the very measurements meant to catch damage."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-distance') && (
      <Part
        id="part-distance"
        index={6}
        eyebrow="Growing the patch"
        title="What a bigger distance actually buys, in qubits and in tolerance"
        lede="Distance 3 corrects one error anywhere on the patch. Distance 5 corrects two. The relationship between how big the patch gets and how much protection that buys is exact arithmetic, not a trend."
      >
        <Prose>
          <p>
            A rotated surface code of distance d uses d^2 data qubits and
            d^2 - 1 ancillas, one fewer than the data qubits because the code
            protects a single logical qubit and the count of independent
            checks is always one less than the number of physical qubits for
            k = 1. It corrects any pattern of up to floor((d - 1) / 2) errors
            landing anywhere on the patch, the same formula the QEC chapter
            stated for [[n, k, d]] codes in general, applied here to a code
            whose checks stay local at every size.
          </p>
          <MathText value="n = d^2, \qquad \text{ancillas} = d^2 - 1, \qquad \text{corrects up to } \left\lfloor \frac{d-1}{2} \right\rfloor \text{ errors}" display />
          <p>
            Distance climbs by 2 with every step, from 3 to 5 to 7, and the
            errors tolerated climbs by 1 each time: 1, then 2, then 3. The
            qubit count climbs faster, roughly doubling and then some at each
            step, because it grows as the square of a number that is itself
            growing. That mismatch, more qubits for a slower gain in
            tolerance, is the honest price of this kind of code, and it is
            paid before any noise is even discussed.
          </p>
        </Prose>

        <Figure
          id="distance"
          label="Distance, qubits, and tolerated errors"
          caption="Drag distance from 3 to 11. Data qubits grow as d squared; tolerated errors grow by one every two steps of distance. The two numbers do not grow at the same rate."
        >
          <SurfaceDistance />
        </Figure>

        <Row>
        <Takeaway>
          A distance d patch uses d^2 data qubits and corrects up to
          floor((d-1)/2) errors anywhere on it. Qubit count grows as the
          square of distance; tolerated errors grow only linearly with it.
          This is a cost paid regardless of how good the hardware is.
        </Takeaway>

        <Trap
          claim="Doubling the qubits roughly doubles the errors a code can survive."
          truth="Doubling the qubits means the distance grows by about the square root of 2, since n = d^2, and tolerated errors grows with distance, not with qubit count directly. The figure's own numbers show tolerance climbing far slower than the qubit count spent on it."
        />
        </Row>

        <SelfCheck
          question="A distance 5 patch and a distance 7 patch. How many more data qubits does the larger one use, and how many more errors can it correct?"
          answer="49 minus 25 is 24 more data qubits, for one more tolerated error: floor(6/2) = 3 against floor(4/2) = 2. Nearly two dozen extra qubits buy exactly one additional error's worth of protection, which is the arithmetic behind every real cost estimate for this code."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-threshold') && (
      <Part
        id="part-threshold"
        index={7}
        eyebrow="When bigger stops helping"
        title="The threshold, and what is on each side of it"
        lede="A bigger patch is not automatically a better one. Below some physical error rate, more redundancy helps. Above it, more redundancy has more ways to fail."
      >
        <Prose>
          <p>
            The QEC chapter's own threshold part showed the shape of this
            argument on the three qubit code: below a crossing point,
            encoding lowers the error rate, and each extra level of nesting
            squares it again. A surface code follows the same shape, with
            distance playing the role concatenation depth played there. Near
            the threshold error rate p_th, the logical error rate of a
            distance d code scales roughly as:
          </p>
          <MathText value="p_L \;\approx\; p_{\text{th}} \left(\frac{p}{p_{\text{th}}}\right)^{(d+1)/2}" display />
          <p>
            Below p_th, the ratio inside the parentheses is less than 1, so
            raising the exponent by growing d drives p_L down, and a bigger
            patch is a strictly better one. Above p_th, that same ratio is
            greater than 1, and raising the exponent now drives p_L up: a
            bigger patch fails more often than a smaller one, not less.
          </p>
          <p>
            This is not a subtlety to footnote. It is the reason a hardware
            roadmap quotes a target gate error rate before it quotes a target
            qubit count. A device above threshold cannot be helped by adding
            qubits to its code at all; the entire strategy this chapter
            describes only works on the correct side of one number.
          </p>
        </Prose>

        <Figure
          id="threshold"
          label="Logical error against physical error, at three distances"
          wide
          caption="Drag the physical error rate. Below the dashed threshold line, d = 7 beats d = 5 beats d = 3. Cross it, and the ordering reverses exactly."
        >
          <SurfaceThreshold />
        </Figure>

        <RealWorld title="What Google and IBM's experiments actually showed">
          <p>
            The headline result in recent superconducting surface code
            experiments is not a working logical qubit running a long
            algorithm. It is that increasing distance measurably lowered the
            logical error rate, the qualitative signature of running below
            threshold, which had not been convincingly demonstrated before.
            That is a necessary milestone on the way to a useful logical
            qubit, not the thing itself.
          </p>
        </RealWorld>

        <Row>
        <Takeaway>
          Below the threshold error rate, growing the patch lowers the
          logical error rate, faster at higher distance. Above it, the same
          growth raises the logical error rate instead. Everything this
          chapter's distance part showed about bigger patches assumes the
          device is on the correct side of that line.
        </Takeaway>

        <Trap
          claim="A quoted threshold, like one percent, is a fixed property of the surface code."
          truth="It depends on the noise model and the decoder assumed, exactly the caveat the QEC chapter raised for its own three qubit code threshold. Change either and the number moves, sometimes by a large factor, which is why a serious claim always names both."
        />
        </Row>

        <SelfCheck
          question="A device runs at a physical error rate just above threshold. A team proposes fixing this by moving from a distance 5 to a distance 9 code. What does the threshold curve say will happen?"
          answer="It will get worse, not better. Above threshold, larger distance drives the logical error rate up rather than down, since the ratio p over p_th exceeds 1 and a larger exponent on a number above 1 makes it larger. The fix has to lower the physical error rate itself; no amount of extra distance helps from the wrong side of the threshold."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-traps') && (
      <Part
        id="part-traps"
        index={8}
        eyebrow="The chapter on one page"
        title="What is true, and what everybody says instead"
        lede="Surface codes are the error correction result closest to an actual product announcement, which is exactly why the sentences about them need the most care."
      >
        <Figure
          id="claims"
          label="Six claims, and whether they hold"
          wide
          caption="Each row is a sentence a reader might repeat after a short account of surface codes. Select one for the reason it holds or fails. The panel underneath is the ordinary reference summary."
        >
          <SurfaceClaimsTable />
        </Figure>

        <Row cols={2}>
        <Trap
          claim="A surface code decoder just reads the syndrome table, like the three qubit code did."
          truth="A lookup table works when a syndrome names its error uniquely, which is true for a single error on this small patch. At any size worth building, more than one error can land, syndromes can overlap, and a decoder has to solve a matching problem: find the most likely error consistent with the pattern. This chapter defines what a decoder is given. Building one is deferred."
        />

        <Trap
          claim="Surface codes will make quantum computers immediately practical once built."
          truth="A working logical qubit at a useful error rate is still roughly a thousand physical qubits by current estimates, the same order the QEC chapter quoted for fault tolerant overhead in general, and syndromes have to be decoded continuously, in real time, for the whole computation. The surface code is the leading path there, not a shortcut past the cost."
        />
        </Row>

        <Takeaway>
          A surface code catches both kinds of error with checks that never
          reach past their own neighbours, which is what lets it be built at
          the size real hardware is. Its syndrome is computed the same way
          any stabiliser code's is; its distance is the shortest logical
          string; and every bit of the protection it buys is conditional on
          running below a threshold error rate that depends on the noise and
          the decoder, not on the code alone.
        </Takeaway>

        <SelfCheck
          question="One sentence: what does a surface code trade for keeping every check local?"
          answer="Qubit count. It uses far more physical qubits per logical qubit than a code like Shor's or Steane's for the same distance, because spreading checks over a two-dimensional grid with only near-neighbour interactions costs more redundancy than a code allowed to wire any two qubits together directly."
        />
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="End of advanced chapter 4"
        lede="The error correction chapter proved a complete code could exist. This chapter is the version of that proof a chip can actually be wired for, and it is the code every serious fault tolerant roadmap is built around today."
        settled={[
          'Say why a code needing only local checks is a stricter and more useful result than a code that merely catches every error.',
          'Read a plaquette as both a Pauli string and the CNOT circuit that measures it.',
          'Show why X-type and Z-type checks on this lattice always commute, from the even-overlap rule.',
          'Read a syndrome off a planted error, and say what naming the error from it requires when more than one lands.',
          'Define a logical operator as a string that commutes with every check, and the code distance as its shortest weight.',
          'State the relationship between distance, qubit count and tolerated errors, and say why more qubits only help below the threshold error rate.',
        ]}
        deferred={[
          {
            k: 'Real decoders',
            v: 'Minimum-weight perfect matching and union-find are the two families actually run on hardware. Both turn a syndrome into a proposed correction fast enough to keep up with a running device, which this chapter only described the need for.',
          },
          {
            k: 'Color codes and other topological codes',
            v: 'The surface code is one member of a family of local, topological codes. Color codes trade a different qubit overhead for the ability to implement more logical gates without extra machinery.',
          },
          {
            k: 'Lattice surgery and magic state distillation',
            v: 'How logical qubits on separate patches interact, and how a logical qubit gets access to gates a stabiliser code cannot implement directly. Both are how a patch like this one becomes a working piece of a real algorithm.',
          },
          {
            k: 'Circuit-level noise',
            v: 'This chapter\'s threshold model treats an error as a fact about a qubit at one moment. Real hardware also makes errors during the CNOTs that measure the syndrome itself, which is where most of a real threshold calculation\'s difficulty actually lives.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

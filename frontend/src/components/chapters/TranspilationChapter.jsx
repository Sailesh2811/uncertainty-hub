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
import RouteMaps from './figures/RouteMaps.jsx'
import RouteSwapCost from './figures/RouteSwapCost.jsx'
import RouteLayout from './figures/RouteLayout.jsx'
import RouteRouters from './figures/RouteRouters.jsx'
import RouteHeavyHex from './figures/RouteHeavyHex.jsx'
import RouteSuccess from './figures/RouteSuccess.jsx'
import RoutePasses from './figures/RoutePasses.jsx'
import './chapters.css'

/**
 * Coupling Maps, SWAPs and Heavy Hex: the second lesson of the Compiling
 * course.
 *
 * The gate decomposition lesson turned every gate into the chip's native
 * set. This one places the circuit on the chip: the coupling map as a graph,
 * the SWAPs a distant CNOT costs, the initial layout, routing as search
 * (a greedy router and SABRE with its reverse pass), what heavy hex costs in
 * SWAPs against what it buys in yield, how counts become a success estimate,
 * and the pass list of a transpiler.
 *
 *  - 01 coupling maps: degree and diameter of five 27-qubit maps.
 *  - 02 a CNOT d apart costs d − 1 SWAPs, 3(d − 1) + 1 CNOTs.
 *  - 03 layout: the same four CNOTs need 7 SWAPs or none.
 *  - 04 routing: greedy, SABRE, SABRE with the reverse-pass layout.
 *  - 05 heavy hex against a line, a square grid and all to all.
 *  - 06 counts and depth to a success estimate.
 *  - 07 a transpiler as passes, on a QAOA layer.
 *  - 08 recap.
 *
 * Every number comes from lib/quantum/routing.js and is pinned in
 * TranspilationChapter.test.jsx and routing.test.js.
 */

const FIGURES = ['maps', 'swapcost', 'layout', 'routers', 'heavyhex', 'success', 'passes']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="gate_decomposition" />: native gates, and a SWAP as three CNOTs.</> },
  { k: 'Figures', v: '7, each computed by the router it describes' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A coupling map is a graph: physical qubits are nodes, and an edge joins two qubits that can run a two-qubit gate directly.', rests: 'On 27 qubits a line has diameter 26, a ring 13, a square grid 9, IBM\'s Falcon heavy hex 12, and all to all 1 (Fig. 1).' },
  { claim: 'A CNOT between qubits d apart costs d − 1 SWAPs, which is 3(d − 1) + 1 CNOTs in all.', rests: 'Each SWAP moves one qubit one step, and a SWAP is three CNOTs. At d = 5: 13 CNOTs, and 0.937 instead of 0.995 at 0.5% per CNOT (Fig. 2).' },
  { claim: 'The initial layout can decide the SWAP count, and finding the best layout is hard in general.', rests: 'Four CNOTs on a line: 7 SWAPs from the trivial layout, none from a layout along their path (Fig. 3).' },
  { claim: 'SABRE beats a greedy router by looking ahead, and its reverse pass finds a better starting layout.', rests: 'QFT on six qubits: 20, 16 and 11 SWAPs on a line; 19, 14 and 8 on heavy hex (Fig. 4).' },
  { claim: 'Heavy hex costs more SWAPs than a square grid and buys fewer frequency collisions and less crosstalk.', rests: 'Six-qubit QFT: 8 SWAPs on heavy hex, 5 on the grid, 11 on a line, 0 all to all (Fig. 5).' },
  { claim: 'A first estimate of success multiplies (1 − e) over every gate and a decoherence factor over the run.', rests: 'QFT 6 on heavy hex: 0.610 after SABRE with its layout, 0.502 after the greedy router (Fig. 6).' },
  { claim: 'A transpiler is a list of passes: unroll, layout, route, cancel and merge, resynthesize, schedule.', rests: 'A QAOA layer on a line of three: 9 gates, 39, 42, then 34 with 7 CNOTs (Fig. 7).' },
]

export default function TranspilationChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('transpilation_and_routing', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="transpilation_and_routing"
        title="Coupling Maps, SWAPs and Heavy Hex"
        lede="A circuit on paper applies a CNOT between any two qubits. A chip can apply it only between qubits that are wired together. This chapter places a circuit on a chip, counts the SWAPs that the wiring forces, and shows how a transpiler keeps that count down."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Read a coupling map as a graph and find its degree and diameter.</li>
            <li>Count the SWAPs and CNOTs a distant two-qubit gate costs.</li>
            <li>Explain why the initial layout matters and why finding the best one is hard.</li>
            <li>Describe a greedy router and SABRE, including its reverse pass.</li>
            <li>Say what heavy hex costs in SWAPs and what it buys.</li>
            <li>Turn gate counts and depth into a success estimate, and name the passes of a transpiler.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-coupling') && (
      <Part
        id="part-coupling"
        index={1}
        eyebrow="Coupling maps"
        title="A chip is a graph"
        lede="Which pairs of qubits can run a two-qubit gate is fixed when the chip is made. Draw it as a graph and two numbers describe it."
      >
        <Split>
        <Prose>
          <p>
            A physical qubit is a real device on the chip. A logical qubit is
            a wire in your circuit. The transpiler is the program that turns
            your circuit into one the chip can run, and part of its job is to
            decide which physical qubit carries each logical one.
          </p>
          <p>
            The coupling map says which pairs of physical qubits can run a
            two-qubit gate directly. As a graph, each physical qubit is a
            node, and an edge joins two nodes that are coupled. The{' '}
            <LessonLink id="multi_qubit_system" /> lesson noted that real
            machines do not connect everything to everything; this graph is
            the exact statement of what they do connect.
          </p>
          <p>
            Two numbers describe it. The degree of a qubit is how many
            neighbours it has. The distance between two qubits is the number
            of edges on the shortest path between them, and the diameter is
            the largest distance in the graph. Low degree is easy to build.
            Low diameter is what the circuit wants.
          </p>
          <p>
            On 27 qubits, a line has degree at most 2 and diameter 26. Joining
            its ends into a ring halves the diameter to 13. A square grid with
            rows of six has degree up to 4 and diameter 9. IBM&apos;s 27-qubit
            Falcon chips use heavy hex: 6 qubits with one neighbour, 13 with
            two, 8 with three, a mean degree of 2.07 and diameter 12. All to
            all, which trapped ions come close to, has diameter 1.
          </p>
        </Prose>

        <Figure
          id="maps"
          label="Five coupling maps of 27 qubits"
          caption="Pick a map and read its largest degree and its diameter. Tap two qubits to trace the shortest path between them and the SWAPs a CNOT between them would need. Heavy hex sits between the line and the grid: no qubit has more than three neighbours, and the far corners are 12 steps apart."
        >
          <RouteMaps />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Diameter of a line and a ring"
          question="Find the diameter of a line of n qubits and of a ring of n qubits, for n = 27."
          steps={[
            { do: 'On a line, the two end qubits are n − 1 = 26 edges apart, and no pair is farther.', why: 'The only path between the ends is the whole line.' },
            { do: 'On a ring, a pair can go either way round, so the distance is the shorter way: at most ⌊n/2⌋ = 13.', why: 'Opposite qubits split 27 edges into 13 and 14.' },
          ]}
          answer={<p>Diameter 26 for the line, 13 for the ring. One extra edge halves the worst case.</p>}
        />

        <Rail>
          <RealWorld title="A full-size chip">
            In the app&apos;s saved calibration snapshot of <code>ibm_brisbane</code>, 127
            qubits and 141 couplers, no qubit has more than three neighbours
            and the diameter is 39. A square grid of 121 qubits has diameter 20.
          </RealWorld>

          <Takeaway>
            A coupling map is a graph of which qubits can interact. Degree is
            neighbours per qubit; diameter is the longest shortest path. On 27
            qubits heavy hex has degree at most 3 and diameter 12.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="On a ring of 27 qubits, how far apart are qubits 0 and 20?"
          answer="Going up from 0 takes 20 steps; going down through 26, 25 and so on takes 27 − 20 = 7. The distance is the shorter, 7."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-swap-cost') && (
      <Part
        id="part-swap-cost"
        index={2}
        eyebrow="The cost of a SWAP"
        title="A CNOT d apart costs d − 1 SWAPs"
        lede="When two qubits are not neighbours, the transpiler moves one of them with SWAP gates until they are."
      >
        <Split>
        <Prose>
          <p>
            A SWAP exchanges the states of two coupled qubits. The{' '}
            <LessonLink id="gate_decomposition" /> lesson built it from three
            CNOTs. Applying one SWAP moves a logical qubit one step along the
            coupling map.
          </p>
          <p>
            Suppose a CNOT needs logical qubits that sit d edges apart. Moving
            one of them along the shortest path, each SWAP lowers the distance
            by one. After d − 1 SWAPs they are neighbours, and the CNOT runs.
            The cost in CNOTs is
          </p>
          <MathText value="N_{\mathrm{CNOT}} \;=\; 3(d - 1) + 1" display />
          <p>
            The logical qubits do not move back afterwards. The transpiler
            records where each one now sits and uses that layout for the rest
            of the circuit. That record is why the order of gates matters:
            one SWAP can bring a later pair closer or push it apart.
          </p>
          <p>
            Every CNOT can fail. If each fails with probability e2, and
            failures are independent, the chance that none of N fails is
            (1 − e2) to the power N. With e2 = 0.5%, a round number used
            in this chapter as an illustration, a single CNOT succeeds 99.5% of
            the time.
          </p>
        </Prose>

        <Figure
          id="swapcost"
          label="Moving q0 toward q1"
          caption="q0 starts on physical qubit 0 and q1 on physical qubit d of a line. Step through the SWAPs: each moves q0 one place to the right. After d − 1 of them the two are neighbours. The readout gives the CNOT count and the chance that no CNOT fails at 0.5% each."
        >
          <RouteSwapCost />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A CNOT five steps apart"
          question="On a line, q0 is on physical qubit 0 and q1 on physical qubit 5. Count the SWAPs and CNOTs, and the chance that no CNOT fails at e2 = 0.5%."
          steps={[
            { do: 'd = 5, so d − 1 = 4 SWAPs.', why: 'Each SWAP moves q0 one step closer.' },
            { do: '4 × 3 + 1 = 13 CNOTs.', why: 'Three per SWAP, then the CNOT itself.' },
            { do: '0.995¹³ = 0.937.', why: 'Thirteen independent chances to fail.' },
          ]}
          answer={<p>4 SWAPs and 13 CNOTs. The gate that would succeed 99.5% of the time on neighbours now succeeds about 93.7% of the time: thirteen times the error of one CNOT, to first order.</p>}
        />

        <Rail>
          <Trap
            claim="After the CNOT, the SWAPs must be undone to put the qubits back."
            truth="They need not be. The transpiler keeps track of the new layout and reads the final measurement through it. Undoing the SWAPs would double their cost for nothing."
          />

          <Takeaway>
            Two qubits d apart need d − 1 SWAPs, so a CNOT between them costs
            3(d − 1) + 1 CNOTs. Every extra CNOT is another chance to fail.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="How many CNOTs does a CNOT between qubits 2 and 9 of a line cost?"
          answer="d = 7, so 6 SWAPs and 3 × 6 + 1 = 19 CNOTs."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-layout') && (
      <Part
        id="part-layout"
        index={3}
        eyebrow="Layout"
        title="Where each qubit starts can decide the SWAP count"
        lede="Before routing, the transpiler chooses an initial layout: the physical qubit each logical qubit starts on."
      >
        <Split>
        <Prose>
          <p>
            The trivial layout puts logical qubit k on physical qubit k. It is
            the default when nothing better is known, and it ignores the
            circuit.
          </p>
          <p>
            Take four CNOTs on five qubits: (q0, q2), (q2, q4), (q4, q1),
            (q1, q3). Draw the pairs as a graph of their own, the interaction
            graph, and it is a path: q0, q2, q4, q1, q3. On a line with the
            trivial layout, the four pairs start 2, 2, 3 and 2 apart, and
            the greedy router of part 04 adds 7 SWAPs. Lay the path along the
            line instead, q0 on 0, q2 on 1, q4 on 2, q1 on 3, q3 on 4, and every
            pair is already adjacent: no SWAP at all.
          </p>
          <p>
            A circuit needs no SWAP exactly when its interaction graph fits
            inside the coupling map, edge for edge. Deciding whether one graph
            fits inside another is the subgraph isomorphism problem, which is
            NP-complete. Siraichi and colleagues showed in 2018 that choosing
            the layout and SWAPs with the fewest SWAPs is NP-hard as well.
            NP-hard means no known method finds the best answer for every
            circuit in time that grows only polynomially with its size. So
            transpilers use heuristics: rules that are fast and usually good,
            with no guarantee of the best answer.
          </p>
        </Prose>

        <Figure
          id="layout"
          label="Two layouts for the same four CNOTs"
          caption="The circuit is CNOT(q0, q2), CNOT(q2, q4), CNOT(q4, q1), CNOT(q1, q3) on a line of five. The bars give each pair's distance at the start. With the trivial layout every pair starts 2 or 3 apart and the greedy router adds 7 SWAPs. With the layout along the path every pair is adjacent and it adds none."
        >
          <RouteLayout />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="GHZ on heavy hex"
          question="A five-qubit GHZ circuit is H on q0 then CNOTs (q0, q1), (q1, q2), (q2, q3), (q3, q4). On the Falcon map, physical 0, 1, 2, 3 form a path but 3 and 4 are not coupled. What does the trivial layout cost, and what does a better one cost?"
          steps={[
            { do: 'The first three CNOTs are on edges 0-1, 1-2 and 2-3.', why: 'Read off the coupling map.' },
            { do: 'Physical 3 and 4 are 3 apart (3, 2, 1, 4), so the greedy router adds 2 SWAPs.', why: 'd − 1 with d = 3.' },
            { do: 'The chip has paths of five, for example 0, 1, 2, 3, 5. Put the chain there and every CNOT is on an edge.', why: 'The interaction graph of GHZ is a path.' },
          ]}
          answer={<p>2 SWAPs from the trivial layout, none from a layout along a path of the chip. SABRE&apos;s layout search, part 04, finds such a path.</p>}
        />

        <Rail>
          <Takeaway>
            The initial layout maps logical qubits to physical ones. If the
            circuit&apos;s interaction graph fits inside the coupling map, a
            layout with no SWAPs exists. Finding the best layout is hard in
            general, so transpilers use heuristics.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="A circuit's three CNOTs are (q0, q1), (q1, q2) and (q0, q2). Can any layout on a line avoid SWAPs?"
          answer="No. The interaction graph is a triangle, and a line contains no triangle: of three qubits on a line, at most two pairs are adjacent. At least one SWAP is needed whatever the layout."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-routing') && (
      <Part
        id="part-routing"
        index={4}
        eyebrow="Routing"
        title="Choosing the SWAPs is a search"
        lede="A greedy router fixes one gate at a time. SABRE looks at the gates that are waiting and the ones after them, and runs the circuit backwards to choose its start."
      >
        <Split>
        <Prose>
          <p>
            Routing is the step that inserts SWAPs so that every two-qubit gate
            lands on an edge. The greedy router takes gates in order. When a
            gate&apos;s qubits are apart, it moves the first qubit along a
            shortest path until they meet: d − 1 SWAPs. It never looks at the
            gates that come later.
          </p>
          <p>
            SABRE, by Gushu Li, Yufei Ding and Yuan Xie (2019), looks ahead.
            Its front layer F holds the gates whose earlier gates have all run.
            Any gate of F already on an edge runs at once. When none can, SABRE
            tries every SWAP on an edge touching a front-layer qubit and scores
            the layout it would leave:
          </p>
          <MathText value="H \;=\; \frac{1}{|F|}\sum_{g \in F} D(g) \;+\; W\,\frac{1}{|E|}\sum_{g \in E} D(g)" display />
          <p>
            Here D(g) is the distance between the two qubits of gate g under
            that layout, E is the extended set, the next 20 two-qubit gates
            after the front layer, and W = 0.5 weights them less. It picks the
            SWAP with the lowest H. A small decay factor, raised on qubits that
            were just swapped, spreads the SWAPs so they can run side by side.
          </p>
          <p>
            The reverse pass chooses the start. Route the circuit forward from
            some layout. Then route the circuit reversed, starting from the
            layout where the forward pass ended. Where the reverse pass ends is
            a layout that suits the first gates of the circuit, because they
            were the last gates of the reversed run. The real routing starts
            there.
          </p>
        </Prose>

        <Figure
          id="routers"
          label="Routing the six-qubit QFT three ways"
          caption="Choose a map and a router, then step through the SWAPs to watch the logical qubits move. On a line the greedy router adds 20 SWAPs, SABRE from the trivial layout 16, and SABRE from its reverse-pass layout 11. On heavy hex the same three give 19, 14 and 8."
        >
          <RouteRouters />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The QFT on six qubits"
          question="The six-qubit QFT has a controlled phase between every pair: 15 of them, 30 CNOTs once unrolled. Route it on heavy hex three ways and count CNOTs."
          steps={[
            { do: 'Greedy, trivial layout: 19 SWAPs, 30 + 57 = 87 CNOTs.', why: 'Three CNOTs per SWAP.' },
            { do: 'SABRE, trivial layout: 14 SWAPs, 72 CNOTs.', why: 'Lookahead picks SWAPs that help later gates too.' },
            { do: 'SABRE with its reverse-pass layout: 8 SWAPs, 54 CNOTs.', why: 'A better start needs fewer moves.' },
          ]}
          answer={<p>From 87 CNOTs to 54 for the same circuit on the same chip. All to all needs none of these SWAPs and runs 30.</p>}
        />

        <Rail>
          <Trap
            claim="SABRE finds the fewest SWAPs."
            truth="It is a heuristic. It is fast and usually much better than greedy routing, but it can miss: it is run from several starting layouts and the best result is kept for exactly that reason."
          />

          <Takeaway>
            Greedy routing fixes one gate at a time. SABRE scores each SWAP by
            the distances of the waiting gates and the next 20, and its reverse
            pass picks the starting layout.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Why does routing the reversed circuit help choose the starting layout?"
          answer="The reversed circuit ends with the original circuit's first gates. Routing it moves the qubits into a layout where those gates are cheap, so starting the forward run from that layout serves the first gates well."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-heavy-hex') && (
      <Part
        id="part-heavy-hex"
        index={5}
        eyebrow="Routing on heavy hex"
        title="Fewer neighbours, more SWAPs, fewer collisions"
        lede="Heavy hex gives each qubit at most three neighbours. Routing pays for that; the chip gains in yield and crosstalk."
      >
        <Split>
        <Prose>
          <p>
            Route three six-qubit circuits with SABRE, starting from its
            reverse-pass layout, on four 27-qubit maps. A GHZ chain is a path, and every map contains a path
            of six, so it needs no SWAP anywhere. The QFT needs 11 SWAPs on a
            line, 8 on heavy hex, 5 on the square grid and none all to all. A
            seeded random circuit of six layers needs 10, 9, 6 and 0.
          </p>
          <p>
            So heavy hex costs SWAPs against a square grid. IBM chose it anyway
            for two reasons. The <LessonLink id="superconducting_chip" /> lesson
            gave the first: fixed-frequency transmons collide when neighbours
            sit too close in frequency, and fewer neighbours means fewer pairs
            that can collide, so more chips work. The second is crosstalk:
            a gate disturbs the qubits next to it, and fewer neighbours means
            fewer qubits disturbed.
          </p>
          <p>
            The lattice also suits error correction. Chamberland, Zhu, Yoder,
            Hertzberg and Cross (2020) designed heavy hex for codes that use
            flag qubits on a graph of degree at most three. A compiled circuit
            pays for the low degree in SWAPs.
          </p>
        </Prose>

        <Figure
          id="heavyhex"
          label="One circuit on four chips"
          caption="Pick a circuit. The bars are CNOTs after routing with SABRE and its reverse-pass layout on each 27-qubit map, with SWAPs alongside. GHZ needs no SWAP on any map. For the QFT and the random circuit the order is the order of degree: line most, heavy hex next, square grid less, all to all none."
        >
          <RouteHeavyHex />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The QFT on heavy hex against a grid"
          question="After routing, the six-qubit QFT has 54 CNOTs on heavy hex and 45 on the square grid. At e2 = 0.5%, compare the chance that no CNOT fails."
          steps={[
            { do: 'Heavy hex: 0.995⁵⁴ = 0.763.', why: '54 independent chances to fail.' },
            { do: 'Grid: 0.995⁴⁵ = 0.798.', why: '45 chances.' },
            { do: 'The grid wins by 3.5 points on this count, if its CNOTs were as good.', why: 'The SWAPs are the only difference.' },
          ]}
          answer={<p>The grid wins on paper. On fixed-frequency transmons its CNOTs are not as good, because collisions and crosstalk raise e2, and a grid chip with dead couplers loses more. That is the trade heavy hex makes.</p>}
        />

        <Rail>
          <Trap
            claim="More couplers always make a better chip."
            truth="More couplers cut SWAPs, but each one is another pair that can collide in frequency or leak crosstalk. What matters is the error of the compiled circuit, not the edge count."
          />

          <Takeaway>
            Heavy hex has degree at most 3: two or three inside the lattice,
            one at a few ends. For the six-qubit QFT it needs 8 SWAPs against 5
            on a square grid. In return it has fewer frequency collisions and
            less crosstalk.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Why does the GHZ circuit need no SWAP on heavy hex, when the QFT needs 8?"
          answer="GHZ's CNOTs form a chain, a path of six qubits, and heavy hex contains paths of six. The QFT couples every pair of qubits, a complete graph, and heavy hex has no triangle at all, so SWAPs are unavoidable."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-depth') && (
      <Part
        id="part-depth"
        index={6}
        eyebrow="Depth and error"
        title="From counts to the chance a run succeeds"
        lede="Multiply the chance each gate works, then account for the time the qubits spend waiting."
      >
        <Split>
        <Prose>
          <p>
            Depth is the number of layers when every gate runs as early as
            its qubits allow. It sets how long the run lasts. A simple
            estimate of the chance that a run has no error is
          </p>
          <MathText value="P \;\approx\; (1 - e_1)^{N_1}\,(1 - e_2)^{N_2}\,\exp\!\Big(-\frac{n \cdot \mathrm{depth} \cdot \tau}{T}\Big)" display />
          <p>
            N1 and N2 count one- and two-qubit gates, e1 and e2 are their
            error rates, n is the number of qubits in use, τ is the time of one
            layer and T a coherence time. The last factor is decoherence: each
            qubit loses its state at a rate 1/T for as long as the run lasts.
          </p>
          <p>
            This chapter uses e1 = 0.03%, e2 = 0.5%, τ = 0.1 µs and T = 200 µs.
            These are illustrative values in the range of current
            superconducting devices, not one machine&apos;s calibration. The{' '}
            <LessonLink id="running_on_hardware" /> lesson reads real ones.
          </p>
          <p>
            Fewer SWAPs usually help, but depth counts too. On heavy hex, SABRE
            from the trivial layout runs 72 CNOTs against the greedy
            router&apos;s 87, but its depth is 96 against 78, so the two
            estimates are close: 0.513 and 0.502. This is why a transpiler&apos;s
            optimisation level matters. Qiskit&apos;s levels 0 to 3 search
            harder for a layout and run more passes as the level rises.
          </p>
        </Prose>

        <Figure
          id="success"
          label="Four compilations of one circuit"
          caption="The six-qubit QFT compiled four ways, with the estimate for each. Drag e2 and the coherence time T. At 0.5% and 200 µs, SABRE with its layout on heavy hex reaches 0.610, the greedy router 0.502 and all to all 0.747. Raising e2 to 1% drops the best heavy hex compilation to 0.465."
        >
          <RouteSuccess />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The QFT on heavy hex"
          question="After SABRE with its layout, the six-qubit QFT on heavy hex has 54 CNOTs, 63 one-qubit gates and depth 68 on 6 qubits. Estimate P with the chapter's rates."
          steps={[
            { do: 'Gates: 0.995⁵⁴ × 0.9997⁶³ = 0.763 × 0.981 = 0.749.', why: 'Every gate must work.' },
            { do: 'Decoherence: exp(−6 × 68 × 0.1 / 200) = exp(−0.204) = 0.815.', why: '6 qubits for 6.8 µs each.' },
            { do: 'P = 0.749 × 0.815 = 0.610.', why: 'Multiply the two.' },
          ]}
          answer={<p>About 61%. All to all, with 30 CNOTs and depth 41, gives 0.747; the greedy router on heavy hex, 87 CNOTs and depth 78, gives 0.502.</p>}
        />

        <Rail>
          <Trap
            claim="The estimate P is the probability of getting the right answer."
            truth="It is the chance that no error happened in this model. Some errors leave the answer unchanged and some cancel, and real errors are correlated. It is a ranking tool for compilations, not a prediction of the histogram."
          />

          <Takeaway>
            P multiplies (1 − e) over every gate, then a decoherence factor
            exp(−n · depth · τ / T). Two-qubit gates dominate the product, and
            depth adds decoherence, so a compilation is judged on both.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="A compiled circuit has 40 CNOTs and nothing else matters. What is P at e2 = 1%?"
          answer="0.99⁴⁰ = 0.669. Halving e2 to 0.5% gives 0.995⁴⁰ = 0.818."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-passes') && (
      <Part
        id="part-passes"
        index={7}
        eyebrow="Passes"
        title="A transpiler is a list of passes"
        lede="Each pass rewrites the circuit and hands it on. The order matters, because routing creates new chances to simplify."
      >
        <Split>
        <Prose>
          <p>
            A pass is one rewrite of the whole circuit. A typical list runs:
          </p>
          <ol>
            <li>Unroll every gate into the basis, here rz, sx, x and cx.</li>
            <li>Choose the layout.</li>
            <li>Route, inserting SWAPs, then write each SWAP as three CNOTs.</li>
            <li>Cancel inverse pairs: two gates that undo each other with nothing between them on their qubits, such as two equal CNOTs.</li>
            <li>Merge rotations: rz(a) then rz(b) on one qubit is rz(a + b).</li>
            <li>Resynthesize one-qubit runs: any run of one-qubit gates is one 2 × 2 unitary, which needs at most five basis gates, rz sx rz sx rz.</li>
            <li>Schedule: assign each gate a layer and a start time.</li>
          </ol>
          <p>
            Take one layer of QAOA for MaxCut on a triangle: H on three qubits,
            a ZZ rotation on each of the three pairs, then an X rotation on
            each qubit. That is 9 gates. Compiled for a line of three, with the
            trivial layout and the greedy router, it goes to 39 gates once
            unrolled, 42 after one SWAP, then 40 and 34 after the peephole
            passes, with 7 CNOTs instead of 9 and depth 18 instead of 22.
            Resynthesis finds nothing to shorten here: no run of one-qubit
            gates has a shorter equivalent.
          </p>
        </Prose>

        <Figure
          id="passes"
          label="A QAOA layer through the passes"
          caption="Pick a stage to read its gate list. The bars are the gate count after each stage, with CNOTs in brackets. Unrolling turns 9 gates into 39. Routing adds one SWAP, three CNOTs. Cancellation then removes two of them, and merging rotations removes six one-qubit gates."
        >
          <RoutePasses />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Why a SWAP can cost one CNOT"
          question="The ZZ rotation on (q0, q1) ends with CNOT(0, 1), and the router then inserts SWAP(0, 1) = CNOT(0, 1) CNOT(1, 0) CNOT(0, 1). What does cancellation do?"
          steps={[
            { do: 'Write the run: CNOT(0, 1), CNOT(0, 1), CNOT(1, 0), CNOT(0, 1).', why: 'The SWAP follows the rotation directly.' },
            { do: 'The first two are equal and adjacent, and a CNOT is its own inverse, so both go.', why: 'Cancel inverse pairs.' },
            { do: 'CNOT(1, 0), CNOT(0, 1) remain.', why: 'Two CNOTs where there were four.' },
          ]}
          answer={<p>The SWAP and the rotation&apos;s last CNOT together cost two CNOTs, not four. That is how 9 CNOTs after routing become 7. A pass after routing can recover what routing spent.</p>}
        />

        <Rail>
          <RealWorld title="The course capstone">
            The <Link to="/projects/transpile-and-run-on-ibm" className="lesson-link">transpile and run on IBM project</Link>{' '}
            runs a circuit through these passes, sends it to a real device and
            compares the counts with a prediction.
          </RealWorld>

          <Takeaway>
            Unroll, lay out, route, cancel, merge, resynthesize, schedule.
            Optimisation passes run after routing, because the SWAPs create
            pairs that cancel.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="On one qubit the circuit has H then H. Which pass removes them, and what would happen if they were unrolled first?"
          answer="Cancel inverse pairs removes H H directly. Unrolled first, they become rz sx rz rz sx rz; merging gives rz sx rz sx rz, and resynthesis finds that the run is the identity and removes it. Either order ends with no gates."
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
          <SelfCheck
            question="In one sentence: why does the same circuit run better on one chip than another with the same gate errors?"
            answer="Because the coupling map decides how many SWAPs, and so how many extra CNOTs and layers, the circuit needs, and each extra gate and layer lowers the chance of no error."
          />

          <Takeaway>
            The coupling map sets the SWAPs, the layout and the router decide
            how many, and every SWAP is three CNOTs that can fail. Judge a
            compilation by its two-qubit count and its depth.
          </Takeaway>
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The lab below routes GHZ, QFT and random circuits on five maps with either router and either layout, steps through every SWAP, and turns the counts into a success estimate. The next lesson, <LessonLink id="running_on_hardware" />, runs a compiled circuit and reads what comes back. The course capstone, the <Link to="/projects/transpile-and-run-on-ibm" className="lesson-link">transpile and run on IBM project</Link>, does it end to end.</>}
        settled={[
          'Find the degree and diameter of a coupling map.',
          'Count SWAPs and CNOTs for a distant two-qubit gate.',
          'Explain the initial layout and why the best one is hard to find.',
          'Describe greedy routing, SABRE and its reverse pass.',
          'Estimate the success of a compiled circuit from its counts and depth.',
        ]}
        deferred={[
          {
            k: 'Noise-aware layout',
            v: 'Real transpilers read the calibration and prefer qubits and couplers with lower error, and first look for a layout with no SWAPs at all by exact subgraph matching on small circuits.',
          },
          {
            k: 'Bridge gates and commutation',
            v: 'A CNOT two steps apart can run as a four-CNOT bridge without moving any qubit, and passes that know which gates commute cancel far more than neighbours alone.',
          },
          {
            k: 'Other architectures',
            v: <>Trapped ions and neutral atoms, from <LessonLink id="trapped_ions_and_atoms" />, can couple any pair or move atoms physically, which changes routing into scheduling.</>,
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

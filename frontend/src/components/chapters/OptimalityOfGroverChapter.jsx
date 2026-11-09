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
  Row,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import LbScaling from './figures/LbScaling.jsx'
import LbOneQuery from './figures/LbOneQuery.jsx'
import LbSum from './figures/LbSum.jsx'
import LbCeiling from './figures/LbCeiling.jsx'
import LbOrPoly from './figures/LbOrPoly.jsx'
import LbParity from './figures/LbParity.jsx'
import LbProblems from './figures/LbProblems.jsx'
import './chapters.css'

/**
 * Lower bounds and why Grover is optimal, lesson 2 of the Quantum Complexity
 * and Algorithms Theory course.
 *
 * The Grover chapter stated the √N floor without proof. This chapter proves
 * it twice: the hybrid argument of Bennett, Bernstein, Brassard and Vazirani
 * (1997), and the polynomial method of Beals, Buhrman, Cleve, Mosca and de
 * Wolf (2001), which also settles parity. It ends with what the bounds say
 * about brute-force search for NP witnesses, collision and element
 * distinctness.
 *
 * Eight parts on four pages:
 *
 *  - 01 the statement: Ω(√N) queries, and Grover's ⌊(π/4)√N⌋.
 *  - 02 one query changes the state by at most 2|α_w|.
 *  - 03 summed over w and T: Σ_w ‖ψ_T − ψ_T^w‖ ≤ 2T√N.
 *  - 04 distance to probability, and the bound T ≥ (2N/3 − 1)/(2√N).
 *  - 05 amplitudes are polynomials of degree T; symmetrisation.
 *  - 06 parity needs N/2; OR has approximate degree Θ(√N).
 *  - 07 NP brute force, collision, element distinctness.
 *  - 08 the chapter on one page.
 *
 * Symbols follow the Grover chapter: N items, the marked item w. The query
 * count is T rather than its k, because k is the Hamming weight in part 05,
 * and x is kept for the input bits x_0 … x_(N−1) of the polynomial method.
 * JSX text is not typeset, so every subscript and power is <sub>/<sup>.
 *
 * Every number comes from lib/quantum/lowerBounds.js, which runs Grover on
 * real state vectors; the chapter test pins the worked examples against it.
 */

const FIGURES = ['scaling', 'one-query', 'sum', 'ceiling', 'or-poly', 'parity', 'problems']

/* ψ_t, ψ_t^w and α_w,t written once, so every surface spells them the same. */
const Psi = ({ t = 'T', w = false }) => <>ψ<sub>{t}</sub>{w ? <sup>w</sup> : null}</>
const Gap = ({ t = 'T', w = 'w' }) => <>‖<Psi t={t} /> − ψ<sub>{t}</sub><sup>{w}</sup>‖</>
const Alpha = ({ t, w = 'w' }) => <>α<sub>{t === undefined ? w : `${w},${t}`}</sub></>
const SumGap = () => <>Σ<sub>w</sub> <Gap /></>

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="query_complexity" />: the query model and phase oracles. Grover's algorithm and the trace distance are recalled where they are used.</> },
  { k: 'Figures', v: '7, each computed from real Grover runs or the polynomials it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'Finding one marked item among N with probability 2/3 needs Ω(√N) queries; Grover uses ⌊(π/4)√N⌋.', rests: 'Bennett, Bernstein, Brassard and Vazirani (1997); Zalka (1999) showed the constant π/4 cannot be improved (Fig. 1).' },
  { claim: <>One query changes the state by at most 2|<Alpha />|, where <Alpha /> is the amplitude on w just before it.</>, rests: <>O<sub>w</sub> differs from the identity only on |w⟩, and the unitaries between queries keep distances (Fig. 2).</> },
  { claim: <>Summed over every marked item and every query, <SumGap /> ≤ 2T√N.</>, rests: <>Σ<sub>w</sub> |<Alpha />|² = 1 at each step, and Cauchy-Schwarz gives Σ<sub>w</sub> |<Alpha />| ≤ √N (Fig. 3).</> },
  { claim: 'Success 2/3 for every w needs T ≥ (2N/3 − 1)/(2√N), and T queries allow success at most (1 + 2T√N)/N.', rests: <>An outcome probability moves by at most the trace distance, which is at most ‖a − b‖ (Fig. 4).</> },
  { claim: 'After T queries every amplitude is a polynomial of degree at most T in the input bits, and the acceptance probability has degree at most 2T.', rests: <>Each query multiplies an amplitude by 1 − 2x<sub>i</sub>; symmetrising gives a polynomial in the Hamming weight k (Fig. 5).</> },
  { claim: 'Parity of N bits needs N/2 queries; OR needs Ω(√N), because its approximate degree is Θ(√N).', rests: <>Parity has degree N, and Σ<sub>k</sub> C(N, k)(−1)<sup>k</sup>k<sup>j</sup> = 0 for j &lt; N. Nisan and Szegedy (1994) and Paturi (1992) for OR; a Chebyshev polynomial reaches degree about 0.9√N (Fig. 6).</> },
  { claim: <>Black-box search over 2<sup>n</sup> witnesses needs about 2<sup>n/2</sup> queries; collision needs N<sup>1/3</sup> and element distinctness N<sup>2/3</sup>.</>, rests: 'The search bound applied to a checker; Brassard, Høyer and Tapp (1997), Aaronson and Shi (2004), Ambainis (2004) (Fig. 7).' },
]

export default function OptimalityOfGroverChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('optimality_of_grover', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="optimality_of_grover"
        title="Lower Bounds and Why Grover Is Optimal"
        lede="Grover's algorithm finds a marked item among N with about √N queries. This chapter proves that no quantum algorithm can do better, in two different ways, and uses the same tools to show that parity gets almost no quantum speedup at all."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>State the search lower bound and how close Grover comes to it.</li>
            <li>Prove that one query changes a state by at most 2|<Alpha />|.</li>
            <li>Sum that over every marked item to get T ≥ c√N, with a constant you can compute.</li>
            <li>Turn a distance between states into a limit on success probability.</li>
            <li>Explain why amplitudes after T queries are polynomials of degree T, and use it for parity and OR.</li>
            <li>Say what the bounds mean for NP search, collision and element distinctness.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-search-bound') && (
      <Part
        id="part-search-bound"
        index={1}
        eyebrow="The statement"
        title="Search needs about √N queries, and Grover uses about √N"
        lede="Can you prove that no algorithm beats about √N queries, including ones nobody has thought of yet? A lower bound is exactly that kind of claim, and this one counts queries."
      >
        <Split>
        <Prose>
          <p>
            The setting is the query model of the{' '}
            <LessonLink id="query_complexity" /> lesson. There are N items,
            numbered 0 to N − 1, and at most one of them is marked. As in the{' '}
            <LessonLink id="grovers_algorithm" /> lesson, the marked item is
            called w. The only way to learn anything about the marking is to
            call the oracle. One call is one query.
          </p>
          <p>
            The oracle is the phase oracle O<sub>w</sub>, the Grover lesson's
            U<sub>w</sub>. It multiplies the amplitude of |w⟩ by −1 and leaves
            every other basis state alone. When nothing is marked it does
            nothing at all.
          </p>
          <p>
            A lower bound counts queries and ignores everything else. Between
            queries an algorithm may apply any unitary at all, on as many extra
            qubits as it likes, at no cost. So a lower bound in this model is
            strong: it holds whatever happens between the queries.
          </p>
          <p>
            The theorem, proved by Charles Bennett, Ethan Bernstein, Gilles
            Brassard and Umesh Vazirani in 1997:
          </p>
          <MathText value="\text{any algorithm that finds the marked item with probability} \ge \tfrac{2}{3} \text{ uses } \Omega(\sqrt N) \text{ queries}" display />
          <p>
            Ω(√N) means at least c√N for some constant c &gt; 0 and all large N.
            The Grover lesson ran ⌊(π/4)√N⌋ iterations, one query each, and
            succeeded with probability close to 1. (It called the iteration
            count k; here a query count is T, because k is needed later.) So
            Grover is optimal up to a constant factor. Christof Zalka showed in
            1999 that even the constant cannot be improved: for success close
            to 1, no algorithm uses fewer than about (π/4)√N queries.
          </p>
          <p>
            Parts 02 to 04 prove the bound with an explicit constant:
            T ≥ (2N/3 − 1)/(2√N), which is about √N/3.
          </p>
        </Prose>

        <Figure
          id="scaling"
          label="Three query counts"
          caption={<>Drag n, with N = 2<sup>n</sup> items, on a logarithmic axis. The grey bar is N, what a classical search can need. The accent bar is Grover's ⌊(π/4)√N⌋ and the bar marked Bound is the lower bound (2N/3 − 1)/(2√N) proved in this chapter. The last two grow at the same rate, so the gap between them stays a constant factor, while the classical bar pulls away.</>}
        >
          <LbScaling />
        </Figure>
        </Split>

        <Worked
          title="How close Grover is, at N = 256"
          question="For N = 256, compare Grover's iteration count with the lower bound (2N/3 − 1)/(2√N)."
          steps={[
            { do: '√256 = 16, so Grover runs ⌊(π/4) × 16⌋ = ⌊12.57⌋ = 12 iterations, succeeding with probability 0.9999.', why: 'One query per iteration.' },
            { do: 'The bound is (2 × 256/3 − 1)/(2 × 16) = (170.67 − 1)/32 = 5.302.', why: 'Proved in part 04.' },
            { do: 'So every algorithm needs at least 6 queries for success 2/3. Grover first reaches 2/3 after 8.', why: 'Query counts are whole numbers.' },
          ]}
          answer={<p>At the same target, success 2/3, Grover uses 8 queries against a floor of 6. Its full run of 12 is within a factor of about 2.3 of the bound. A classical search can need 255 checks. The gap between the quantum numbers is in the constant, not in the growth with N.</p>}
        />

        <Row>
          <Trap
            claim="A lower bound only says that the known algorithms are slow."
            truth="It says that every algorithm in the model is slow, including ones nobody has found. The proof never looks at what the algorithm does between queries."
          />

          <Takeaway>
            Any quantum algorithm that finds a marked item among N with
            probability 2/3 needs Ω(√N) queries. Grover's ⌊(π/4)√N⌋ matches it
            up to a constant, and Zalka showed the constant π/4 is exact.
          </Takeaway>
        </Row>

        <SelfCheck
          question={<>An algorithm claims to search N = 10<sup>6</sup> items with 100 queries and success 2/3. Using T ≥ (2N/3 − 1)/(2√N), is that possible?</>}
          answer="No. √N = 1000, so the bound is (666,667 − 1)/2000 = 333.3: at least 334 queries. 100 queries cannot reach success 2/3 for every marked item."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-hybrid') && (
      <Part
        id="part-hybrid"
        index={2}
        eyebrow="One query"
        title={<>One query can move the state by at most 2|<Alpha />|</>}
        lede="How far can a single query move the state? Compare two runs of the same algorithm, one with no marked item and one with item w marked, which differ only at the queries."
      >
        <Split>
        <Prose>
          <p>
            Fix any algorithm that makes T queries. It starts in a fixed state
            and then alternates: a query, then a unitary that does not depend
            on the marking. Run it twice. In the first run nothing is marked,
            so every query does nothing. Call its state after t queries (and
            the unitary that follows) <Psi t="t" />. In the second run item w is
            marked. Call that state <Psi t="t" w />. Both runs start in the same
            state, so <Psi t="0" /> = <Psi t="0" w />.
          </p>
          <p>
            Let <Alpha t="t" /> be the amplitude on |w⟩ in the unmarked state{' '}
            <Psi t="t" />, which is the state just before query t + 1. The oracle
            O<sub>w</sub> changes only that amplitude, flipping its sign. So
            applying O<sub>w</sub> to <Psi t="t" /> moves it by exactly
          </p>
          <MathText value="\big\| O_w\psi_t - \psi_t \big\| \;=\; \big\| 2\alpha_{w,t}\,|w\rangle \big\| \;=\; 2|\alpha_{w,t}|" display />
          <p>
            Now follow the two runs one query further. A unitary does not change
            the distance between two states, so the unitary after the query can
            be ignored. The triangle inequality splits the new distance into the
            old distance and the change this one query made:
          </p>
          <MathText value="\|\psi_{t+1}^w - \psi_{t+1}\| \;\le\; \|O_w\psi_t^w - O_w\psi_t\| + \|O_w\psi_t - \psi_t\| \;=\; \|\psi_t^w - \psi_t\| + 2|\alpha_{w,t}|" display />
          <p>
            Adding this up from t = 0 to T − 1 gives the hybrid bound:
          </p>
          <MathText value="\|\psi_T - \psi_T^w\| \;\le\; \sum_{t=0}^{T-1} 2|\alpha_{w,t}|" display />
          <p>
            If the unmarked run never puts much amplitude on w, the marked run
            cannot end far from it.
          </p>
        </Prose>

        <Figure
          id="one-query"
          label="Distance after each query"
          caption={<>Two real Grover runs: nothing marked, and item 0 marked. Choose N. Grover's unmarked run stays in the uniform state, so <Alpha /> = 1/√N before every query and the bound (accent line) grows by 2/√N per query. The plotted dots are the measured distances. They touch the line after one query and then fall below it, and they never pass the dashed line at 2, the largest distance two unit vectors can have.</>}
        >
          <LbOneQuery />
        </Figure>
        </Split>

        <Worked
          title="Grover at N = 16, item 5 marked"
          question="Measure the distance between the two runs after 1, 2 and 3 queries, and compare it with the hybrid bound."
          steps={[
            { do: <>With nothing marked the oracle does nothing, and the diffusion leaves the uniform state where it is. So <Alpha w="5" /> = 1/√16 = 0.25 before every query.</>, why: 'D|s⟩ = |s⟩.' },
            { do: 'One query: the bound is 2 × 0.25 = 0.5, and the measured distance is exactly 0.5.', why: 'The first step of the bound is an equality.' },
            { do: 'Two queries: the bound is 1.0 and the measured distance 0.968. Three queries: the bound is 1.5 and the distance 1.375.', why: 'The distance is 2 sin(tθ) with sin θ = 1/4, the Grover angle for N = 16.' },
          ]}
          answer={<p>The measured distances 0.5, 0.968, 1.375 stay under the bounds 0.5, 1.0, 1.5. The bound loses a little each step because the two changes do not point exactly the same way.</p>}
        />

        <Row>
          <Trap
            claim="The unitaries between queries could amplify the small difference."
            truth={<>A unitary keeps the distance between any two states. Only the queries can change it, and each one by at most 2|<Alpha />|.</>}
          />

          <Takeaway>
            One query moves a state by at most 2|<Alpha />|, where <Alpha /> is
            the amplitude on w in the unmarked run just before it. So{' '}
            <Gap /> ≤ Σ<sub>t</sub> 2|<Alpha t="t" />|.
          </Takeaway>
        </Row>

        <SelfCheck
          question={<>An algorithm's unmarked run never puts amplitude on item 3: <Alpha t="t" w="3" /> = 0 for every t. What can it say when item 3 is marked?</>}
          answer={<>Nothing. The bound gives <Gap w="3" /> ≤ 0, so the two runs end in the same state and the final measurement has the same statistics. It cannot tell that 3 is marked.</>}
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-hybrid-sum') && (
      <Part
        id="part-hybrid-sum"
        index={3}
        eyebrow="Summing"
        title="Over every marked item, the changes add to at most 2T√N"
        lede="Can one state probe every item at once? Its squared amplitudes add to 1, so summing over all N marked cases turns that limit into the bound."
      >
        <Split>
        <Prose>
          <p>
            Add the hybrid bound over all N possible marked items:
          </p>
          <MathText value="\sum_w \|\psi_T - \psi_T^w\| \;\le\; \sum_{t=0}^{T-1} 2\sum_w |\alpha_{w,t}|" display />
          <p>
            At each t the unmarked run is one normalised state, so
            Σ<sub>w</sub> |<Alpha t="t" />|² ≤ 1. The Cauchy-Schwarz inequality
            says a sum of N numbers is at most √N times the square root of the
            sum of their squares:
          </p>
          <MathText value="\sum_w |\alpha_{w,t}| \;\le\; \sqrt N\,\Big(\sum_w |\alpha_{w,t}|^2\Big)^{1/2} \;\le\; \sqrt N \quad\Longrightarrow\quad \sum_w \|\psi_T - \psi_T^w\| \;\le\; 2T\sqrt N" display />
          <p>
            Now suppose the algorithm can tell every marked item apart from
            the unmarked case: each distance <Gap /> is at least some
            constant c. Then the left side is at least cN, so cN ≤ 2T√N and
          </p>
          <MathText value="T \;\ge\; \tfrac{c}{2}\sqrt N" display />
          <p>
            That is the Ω(√N) bound. Part 04 finds the right c for success
            2/3. The intuition: one state cannot put large amplitude on every
            one of N items, so the queries cannot probe all of them hard at
            once.
          </p>
        </Prose>

        <Figure
          id="sum"
          label="Every marked item, N = 16"
          caption="Sixteen real Grover runs, one per marked item, each compared with the unmarked run after T queries. Drag T. Each bar is one distance, and all sixteen are equal because Grover treats every item the same. The accent dashed line is the per-item bound 2T/√N; the grey dashed line is 2, the largest any distance can be. The readout adds the bars and compares the sum with 2T√N = 8T and with 9.667, the total that part 04 shows success 2/3 needs. At T = 1 the sum is 8, short of 9.667."
        >
          <LbSum />
        </Figure>
        </Split>

        <Worked
          title="The sum at N = 16"
          question="Add the sixteen distances after T = 1 and T = 3 Grover iterations and compare with 2T√N."
          steps={[
            { do: 'T = 1: each distance is 0.5, so the sum is 16 × 0.5 = 8. The bound is 2 × 1 × 4 = 8.', why: <>Equality: one query, and <Alpha /> = 1/√N exactly.</> },
            { do: 'T = 3: each distance is 1.375, so the sum is 22. The bound is 2 × 3 × 4 = 24.', why: 'The distance comes from part 02.' },
          ]}
          answer={<p>The sum 22 sits under 24. Cauchy-Schwarz is tight here because Grover spreads its amplitude evenly; the only loss is in the triangle inequality of part 02.</p>}
        />

        <Row>
          <Trap
            claim="The bound is weak because it only uses the unmarked run."
            truth="That is its strength. The unmarked run is one fixed sequence of states that does not depend on w, and a single state cannot favour every w at once. Each marked run is then compared against it."
          />

          <Takeaway>
            <SumGap /> ≤ 2T√N, from Σ<sub>w</sub> |<Alpha />|² = 1 and
            Cauchy-Schwarz. If each distance must be at least c, then
            T ≥ (c/2)√N.
          </Takeaway>
        </Row>

        <SelfCheck
          question="With N = 64 and T = 3, what is the largest the sum of the 64 distances can be?"
          answer="2T√N = 2 × 3 × 8 = 48. Grover's runs give 47.0, just under it."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-success') && (
      <Part
        id="part-success"
        index={4}
        eyebrow="Success probability"
        title="A small distance means a small change in every outcome"
        lede="If two runs end in nearly the same state, how differently can the final measurement behave? That gap is what turns part 03 into a bound on success."
      >
        <Split>
        <Prose>
          <p>
            For two pure states a and b, the <LessonLink id="distance_measures" />{' '}
            lesson defined the trace distance D = √(1 − |⟨a|b⟩|²) and showed that
            no measurement outcome changes probability by more than D. D is
            also at most the plain distance ‖a − b‖, because
            ‖a − b‖² = 2 − 2 Re⟨a|b⟩ ≥ 2 − 2|⟨a|b⟩| ≥ 1 − |⟨a|b⟩|². The last
            step is (1 − |⟨a|b⟩|)² ≥ 0. So for the outcome w
          </p>
          <MathText value="\big|\,P_w(\psi_T^w) - P_w(\psi_T)\,\big| \;\le\; \|\psi_T^w - \psi_T\|" display />
          <p>
            Suppose the algorithm outputs the marked item with probability at
            least p, whatever w is. Let P<sub>w</sub> be the probability that the
            unmarked run outputs w. These N probabilities add to at most 1.
            Each distance is at least p − P<sub>w</sub>, so summing and using
            part 03:
          </p>
          <MathText value="pN - 1 \;\le\; \sum_w \big(p - P_w\big) \;\le\; 2T\sqrt N \quad\Longrightarrow\quad T \;\ge\; \frac{pN - 1}{2\sqrt N}" display />
          <p>
            For p = 2/3 that is T ≥ (2N/3 − 1)/(2√N), about √N/3. Read the
            other way round, T queries allow success at most
            (1 + 2T√N)/N, for any algorithm.
          </p>
        </Prose>

        <Figure
          id="ceiling"
          label="Success against queries"
          caption="Choose N. The plotted dots are Grover's success probability after T queries. The grey line is the ceiling (1 + 2T√N)/N that no T-query algorithm can beat on every marked item. In the shaded strip the ceiling is below 2/3, so success 2/3 is impossible there. The dots stay under the line and peak near the dashed mark at (π/4)√N."
        >
          <LbCeiling />
        </Figure>
        </Split>

        <Worked
          title="Three distances at N = 16, T = 3"
          question={<>For Grover at N = 16 after 3 queries, with item 5 marked, compare <Gap />, the trace distance and the change in P(output w).</>}
          steps={[
            { do: 'Plain distance: 1.375, from part 02.', why: 'Measured on the two runs.' },
            { do: 'Trace distance √(1 − |⟨a|b⟩|²) = 0.9985.', why: 'Always at most the plain distance.' },
            { do: 'P(output 5) is 0.9613 in the marked run and 1/16 = 0.0625 in the unmarked run: a change of 0.8988.', why: 'Always at most the trace distance.' },
          ]}
          answer={<p>0.8988 ≤ 0.9985 ≤ 1.375. At N = 256 the same argument says 6 queries allow success at most 0.754 for every item; Grover's 6 iterations reach 0.528.</p>}
        />

        <Row>
          <Trap
            claim="If two states are at distance 1.375, they can be told apart with certainty."
            truth="Not necessarily. Certainty needs orthogonal states, trace distance 1. Here the trace distance is 0.9985, so even the best measurement errs a little."
          />

          <Takeaway>
            An outcome probability moves by at most the trace distance, which
            is at most ‖a − b‖. With part 03 this gives T ≥ (pN − 1)/(2√N) and a
            success ceiling (1 + 2T√N)/N.
          </Takeaway>
        </Row>

        <SelfCheck
          question="With N = 16, what is the highest success probability any one-query algorithm can guarantee for every marked item?"
          answer="(1 + 2 × 1 × 4)/16 = 9/16 = 0.5625. Grover's one iteration reaches 0.4727."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-polynomial') && (
      <Part
        id="part-polynomial"
        index={5}
        eyebrow="The polynomial method"
        title="After T queries every amplitude is a polynomial of degree T"
        lede="Can you bound the queries without tracking the state at all? A second method, from Beals, Buhrman, Cleve, Mosca and de Wolf (2001), watches how the answer depends on the input bits."
      >
        <Split>
        <Prose>
          <p>
            Write the input as N bits x<sub>0</sub>, …, x<sub>N−1</sub>, where
            x<sub>i</sub> = 1 means item i is marked. The phase oracle
            multiplies the amplitude of |i⟩ by
            (−1)<sup>x<sub>i</sub></sup> = 1 − 2x<sub>i</sub>, which is a
            polynomial of degree 1 in x<sub>i</sub>.
          </p>
          <p>
            Start with amplitudes that do not depend on the input: degree 0. A
            unitary replaces each amplitude by a fixed linear combination of the
            amplitudes, which cannot raise the degree. A query multiplies some
            amplitudes by 1 − 2x<sub>i</sub>, which raises the degree by at most
            1. By induction, after T queries every amplitude is a polynomial of
            degree at most T in the bits.
          </p>
          <p>
            The probability that the algorithm outputs 1 is a sum of squared
            amplitudes, so it is a polynomial P(x) of degree at most 2T. If the
            algorithm computes a function f with error at most 1/3, then
            |P(x) − f(x)| ≤ 1/3 on every input. The least degree of such a
            polynomial is called the approximate degree of f, written deg̃(f).
            So
          </p>
          <MathText value="T \;\ge\; \tfrac{1}{2}\,\widetilde{\deg}(f)" display />
          <p>
            Some functions depend only on the number of 1s in the input, its
            Hamming weight k. For those, average P over every reordering of the
            bits. Marvin Minsky and Seymour Papert showed in 1969 that the
            average is a polynomial q(k) in one variable, of no higher degree.
            So a lower bound on query count becomes a question about
            one-variable polynomials.
          </p>
        </Prose>

        <Figure
          id="or-poly"
          label="A polynomial for OR"
          caption="OR is 0 at Hamming weight k = 0 and 1 for every k from 1 to N. The curve p(k) is a Chebyshev polynomial of degree d, rescaled so that it is exactly 0 at k = 0. For k ≥ 1 it must stay in the shaded band from 2/3 to 4/3. Choose N and raise d until the error is within 1/3. The least degree that works grows like √N: 4 at N = 16, 8 at N = 64, 15 at N = 256."
        >
          <LbOrPoly />
        </Figure>
        </Split>

        <Worked
          title="Deutsch's algorithm as a polynomial"
          question={<>With N = 2 and one query, write the amplitudes of Deutsch's algorithm and its acceptance probability as polynomials. Use y<sub>i</sub> = (−1)<sup>x<sub>i</sub></sup> = 1 − 2x<sub>i</sub>.</>}
          steps={[
            { do: <>Hadamard, query, Hadamard leaves the index qubit with amplitudes (y<sub>0</sub> + y<sub>1</sub>)/2 on |0⟩ and (y<sub>0</sub> − y<sub>1</sub>)/2 on |1⟩.</>, why: 'Degree 1 = T.' },
            { do: <>P(output 1) = ((y<sub>0</sub> − y<sub>1</sub>)/2)² = (1 − y<sub>0</sub>y<sub>1</sub>)/2, using y<sub>i</sub>² = 1.</>, why: 'Degree 2 = 2T.' },
            { do: <>In the bits: (1 − y<sub>0</sub>y<sub>1</sub>)/2 = x<sub>0</sub> + x<sub>1</sub> − 2x<sub>0</sub>x<sub>1</sub> = x<sub>0</sub> ⊕ x<sub>1</sub>.</>, why: <>Expand y<sub>i</sub> = 1 − 2x<sub>i</sub>.</> },
          ]}
          answer={<p>One query gives a degree 2 acceptance polynomial, and here it is exactly the parity of the two bits. The simulated run gives P(1) = 0 for inputs 00 and 11 and 1 for 01 and 10.</p>}
        />

        <Row>
          <Trap
            claim="A polynomial of low degree means a fast quantum algorithm."
            truth="Only one direction holds. A fast algorithm gives a low-degree polynomial; a low-degree polynomial need not come from any algorithm. The method proves lower bounds."
          />

          <Takeaway>
            After T queries amplitudes have degree at most T and acceptance
            probabilities degree at most 2T. So computing f with error 1/3
            needs T ≥ deg̃(f)/2.
          </Takeaway>
        </Row>

        <SelfCheck
          question="An algorithm makes 5 queries. What is the largest degree its acceptance probability can have?"
          answer="10. Each amplitude has degree at most 5, and a probability is a sum of squares of amplitudes, so degree at most 2 × 5."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-parity') && (
      <Part
        id="part-parity"
        index={6}
        eyebrow="Parity and OR"
        title="Parity needs N/2 queries; OR needs about √N"
        lede="Why does search speed up quadratically while parity barely moves? Two functions, one method, two very different answers."
      >
        <Split>
        <Prose>
          <p>
            Parity is x<sub>0</sub> ⊕ x<sub>1</sub> ⊕ … ⊕ x<sub>N−1</sub>. In the
            ±1 variables it is the product y<sub>0</sub>y<sub>1</sub>⋯y<sub>N−1</sub>,{' '}
            which has degree N. Symmetrise: q(k) must be near 0 at every even k
            and near 1 at every odd k, from 0 to N. So it crosses ½ at least N
            times and has degree at least N. Hence 2T ≥ N, so T ≥ N/2.
          </p>
          <p>
            The bound is reached. Split the bits into pairs and run Deutsch's
            algorithm on each pair: one query gives that pair's parity exactly.
            N/2 queries give the parity of all N bits. With fewer, Edward
            Farhi, Jeffrey Goldstone, Sam Gutmann and Michael Sipser (1998)
            showed that no algorithm does better than guessing.
          </p>
          <p>
            A short way to see the average case uses one identity:
            Σ<sub>k</sub> C(N, k)(−1)<sup>k</sup>k<sup>j</sup> = 0 for every
            power j &lt; N. So any polynomial of degree below N has the same
            total over the even-weight inputs as over the odd-weight ones, and
            its average success on parity is exactly ½.
          </p>
          <p>
            OR asks whether any bit is 1, which is search. The figure in part
            05 built a polynomial for it of degree about 0.9√N. Noam Nisan and
            Mario Szegedy (1994) proved that every approximating polynomial
            has degree at least a constant times √N, and Ramamohan Paturi
            (1992) found the approximate degree of every symmetric function.
            So deg̃(OR) = Θ(√N), the method gives T = Ω(√N), and Grover matches
            it. Parity is the opposite case: a quantum computer saves only a
            factor of 2.
          </p>
        </Prose>

        <Figure
          id="parity"
          label="Parity with too few queries"
          caption="Choose N = 2 or 4 and the number of queries T. The pairing algorithm runs Deutsch's algorithm on the first T pairs and guesses the rest. Each chip is one input with its probability of the right answer. Below N/2 queries every input gets ½. The readout's alternating sums are zero for every power below N, which is why no algorithm with fewer than N/2 queries beats ½ on average."
        >
          <LbParity />
        </Figure>
        </Split>

        <Worked
          title="Four bits, one query"
          question="For N = 4, check that the alternating sums vanish below j = 4, and find the pairing algorithm's success with T = 1 and T = 2."
          steps={[
            { do: <>Σ<sub>k</sub> C(4, k)(−1)<sup>k</sup>k<sup>j</sup> for j = 0, 1, 2, 3, 4 is 0, 0, 0, 0, 24.</>, why: 'Only j = N survives, with value N! = 24.' },
            { do: 'T = 1: one pair is known, the other is a coin. All 16 inputs succeed with probability ½.', why: 'Below N/2 = 2.' },
            { do: 'T = 2: both pairs are known, and every input succeeds with probability 1.', why: 'Exactly N/2 queries.' },
          ]}
          answer={<p>Parity of 4 bits needs 2 queries and no fewer; classically it needs all 4. Compare OR: at N = 256 the Chebyshev polynomial needs degree 15 (error 0.299, while degree 14 gives 0.337), against √N = 16.</p>}
        />

        <Row>
          <RealWorld title="Why this matters for algorithm design">
            A problem whose answer depends on every input bit in a
            parity-like way cannot get more than a constant-factor quantum
            speedup in the query model. Speedups come from structure, such as
            the periodicity Shor's algorithm uses, not from querying in
            superposition alone.
          </RealWorld>

          <Takeaway>
            Parity has degree N, so it needs N/2 queries, and pairing with
            Deutsch's algorithm achieves it. OR has approximate degree Θ(√N),
            which gives the search bound a second time.
          </Takeaway>
        </Row>

        <SelfCheck
          question="How many queries does a quantum algorithm need for the parity of 16 bits, and how many does a classical one need?"
          answer="Quantum: 16/2 = 8, by pairing, and no fewer by the degree argument. Classical: all 16, since any unread bit leaves the parity a coin flip."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-consequences') && (
      <Part
        id="part-consequences"
        index={7}
        eyebrow="Consequences"
        title="No quantum brute force for NP, and matching bounds for other problems"
        lede="What does the √N floor mean for brute-forcing NP problems? The search bound limits every algorithm that treats a problem as a black box, and related problems have their own matching bounds."
      >
        <Split>
        <Prose>
          <p>
            An NP problem has witnesses that a classical program can check.
            Brute force tries all 2<sup>n</sup> candidate witnesses of n bits.
            Treat the checker as the oracle: Grover finds a witness with about
            2<sup>n/2</sup> checks, and the search bound says no algorithm that
            only calls the checker does better. Bennett, Bernstein, Brassard
            and Vazirani turned this into a statement about classes: there is
            an oracle relative to which NP is not contained in BQP. So a
            quantum algorithm for NP-complete problems would have to use the
            structure of the problem, not just its checker.
          </p>
          <p>
            Collision. A function on N inputs is promised to be either
            one-to-one or two-to-one; decide which, or find two inputs with the
            same output. Classically about √N queries are needed (the birthday
            bound). Gilles Brassard, Peter Høyer and Alain Tapp (1997) gave a
            quantum algorithm with N<sup>1/3</sup> queries, and Scott Aaronson
            and Yaoyun Shi (2004) proved N<sup>1/3</sup> is necessary.
          </p>
          <p>
            Element distinctness. Are all N values different? Andris Ambainis
            (2004) found an N<sup>2/3</sup> algorithm using a quantum walk, and
            the Aaronson and Shi paper shows N<sup>2/3</sup> is needed.
            Classically it takes about N queries.
          </p>
          <p>
            For these and many other problems the strongest tool today is the
            adversary method, introduced by Ambainis in 2000. It is named here
            and not developed.
          </p>
        </Prose>

        <Figure
          id="problems"
          label="Three problems, classical against quantum"
          caption={<>Drag N on a logarithmic axis. For each problem the grey bar is the classical query count and the accent bar the quantum one, with constants dropped: search N against √N, collision √N against N<sup>1/3</sup>, element distinctness N against N<sup>2/3</sup>. Each quantum bar has a matching lower bound, so none of the three can be pushed further down in the query model.</>}
        >
          <LbProblems />
        </Figure>
        </Split>

        <Worked
          title="Brute force over 40-bit witnesses"
          question="How many checks does brute force need for a 40-bit witness, classically and with Grover?"
          steps={[
            { do: <>Classically up to 2<sup>40</sup> ≈ 1.1 × 10<sup>12</sup> checks.</>, why: 'Every candidate.' },
            { do: <>√(2<sup>40</sup>) = 2<sup>20</sup> = 1,048,576, so Grover runs ⌊(π/4) × 2<sup>20</sup>⌋ = 823,549 iterations.</>, why: 'One check per iteration.' },
            { do: <>By the search bound, every checker-only algorithm needs at least about 2<sup>20</sup>/3 ≈ 350,000 checks for success 2/3.</>, why: <>Part 04 with N = 2<sup>40</sup>.</> },
          ]}
          answer={<p>Quantum brute force halves the exponent: 40 bits cost like 20 classical bits. A 128-bit search still needs about 2<sup>64</sup> checks, as the <LessonLink id="grovers_algorithm" /> lesson found.</p>}
        />

        <Row>
          <Trap
            claim="The search lower bound proves that quantum computers cannot solve NP-complete problems efficiently."
            truth="It proves that they cannot do so by treating the problem as a black box. An algorithm that uses the problem's structure is not covered, and whether one exists is open."
          />

          <Takeaway>
            Black-box search over 2<sup>n</sup> witnesses costs about
            2<sup>n/2</sup> queries and no less. Collision costs N<sup>1/3</sup>{' '}
            and element distinctness N<sup>2/3</sup>, each with a matching lower
            bound.
          </Takeaway>
        </Row>

        <SelfCheck
          question={<>At N = 10<sup>6</sup>, about how many queries do collision finding and element distinctness need on a quantum computer?</>}
          answer={<>Collision: N<sup>1/3</sup> = 100, against about 1000 classically. Element distinctness: N<sup>2/3</sup> = 10,000, against about 10<sup>6</sup> classically.</>}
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
        lede="Seven claims, each next to the inequality or the figure that supports it."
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
          <SelfCheck
            question="In one sentence: why can no quantum algorithm search N items with far fewer than √N queries?"
            answer="Each query changes the state by at most twice the amplitude on the marked item, and since those amplitudes square-sum to 1, T queries can separate the N marked cases by a total of at most 2T√N, which must reach about N."
          />

          <Takeaway>
            A query moves a state by at most 2|<Alpha />|, and one state cannot
            put much amplitude on every item, so search needs Ω(√N) queries and
            Grover is optimal. Degree counting gives the same answer and shows
            parity needs N/2.
          </Takeaway>
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The lab below runs Grover with every item marked, adds up the distances against 2T√N, plots success against the ceiling, and lets you try parity with too few queries. The next lesson, <LessonLink id="complexity_classes" />, places these query results among BQP, NP and the other classes. The course capstone, the <Link to="/projects/hhl-linear-systems" className="lesson-link">HHL linear systems project</Link>, tests what an exponential speedup needs.</>}
        settled={[
          'State the Ω(√N) search bound and how close Grover comes to it.',
          'Prove the one-query step of the hybrid argument.',
          'Sum it with Cauchy-Schwarz to get T ≥ (pN − 1)/(2√N).',
          'Turn a state distance into a limit on any outcome probability.',
          'Use the polynomial method for parity and OR.',
        ]}
        deferred={[
          {
            k: 'The adversary method',
            v: 'Ambainis\'s adversary bound and its general form with negative weights, by Høyer, Lee and Špalek (2007), which was later shown to be tight for every function up to a constant factor: the strongest lower bound technique known.',
          },
          {
            k: 'Zalka\'s exact constant',
            v: 'The proof that about (π/4)√N queries are needed for success close to 1, which sharpens the inequalities of the hybrid argument until they match Grover exactly.',
          },
          {
            k: 'Approximate degree in general',
            v: 'Paturi\'s formula for symmetric functions and the open questions about the approximate degree of general functions.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

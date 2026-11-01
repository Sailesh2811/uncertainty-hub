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
import DeqPreferenceMatrix from './figures/DeqPreferenceMatrix.jsx'
import DeqScaling from './figures/DeqScaling.jsx'
import DeqLengthSquared from './figures/DeqLengthSquared.jsx'
import DeqRowSpace from './figures/DeqRowSpace.jsx'
import DeqGap from './figures/DeqGap.jsx'
import DeqEndToEnd from './figures/DeqEndToEnd.jsx'
import DeqLandscape from './figures/DeqLandscape.jsx'
import ProtocolRecap from './figures/ProtocolRecap.jsx'
import './chapters.css'

/**
 * Dequantization and Honest Baselines, the last lesson of the Advanced
 * Quantum Algorithms elective (AICTE, 2026-10; written for the earlier
 * complexity course), and a research-track chapter: it completes on reading
 * and ends on open questions.
 *
 * The argument runs in four steps.
 *
 *  - The claim: Kerenidis and Prakash (2017) sample a recommendation in time
 *    polylogarithmic in the matrix size, given a quantum-accessible data
 *    structure. Tang (2019) matches the size dependence classically, given
 *    sample and query access to the same matrix.
 *  - Why: length-squared sampling is the classical counterpart of state
 *    preparation, and for a low-rank matrix a few sampled rows capture the row
 *    space (Frieze, Kannan and Vempala 2004).
 *  - What survives: sparse high-rank problems, Hamiltonian simulation and
 *    quantum data; and the polynomial gaps that remain can be large.
 *  - How to compare fairly: the same input model, the best classical
 *    algorithm, and the cost end to end.
 *
 * Every number comes from lib/quantum/dequantization.js and is pinned in its
 * test and this chapter's test. Exponents are cited from the papers named;
 * the quantum recommendation bound is stated in the literature only as
 * poly(k) polylog(mn), so its curve is a labelled stand-in.
 */

// Notation used across the prose. JSX text is not typeset, so subscripts and
// powers are written with <sub> and <sup> rather than as A_ij or 10^12.
const Aij = () => <>A<sub>ij</sub></>
const Ai = () => <>‖A<sub>i</sub>‖</>
const AF = () => <>‖A‖<sub>F</sub></>
const Ten = ({ e }) => <>10<sup>{e}</sup></>

const FIGURES = ['matrix', 'scaling', 'lengthsq', 'rowspace', 'gap', 'endtoend', 'landscape']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="complexity_classes" /> and <LessonLink id="hhl_algorithm" /> from the core computation course. Matrices, rank and projections are used as in the Mathematical Methods course; singular values are explained as they come</> },
  { k: 'Figures', v: '7, each computed from the sampling or cost formula it shows' },
  { k: 'Practice', v: 'Six worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and this field\'s open research questions' },
]

const RECAP = [
  { part: '01', claim: 'Kerenidis and Prakash sample a good recommendation in time polylogarithmic in the matrix size.', rests: 'A low-rank preference matrix and a data structure that prepares its rows as quantum states (Fig. 1).' },
  { part: '02', claim: 'Tang\'s classical algorithm has the same polylogarithmic dependence on size.', rests: 'Sample and query access to the same matrix; the price is a factor of about k¹²ε⁻¹² in rank and precision (Fig. 2).' },
  { part: '03', claim: 'Length-squared sampling is the classical counterpart of state preparation.', rests: <>Measuring the state of row i returns entry j with probability <Aij />²/<Ai />² (Fig. 3).</> },
  { part: '04', claim: 'For a low-rank matrix a few sampled rows capture almost all of it; for a full-rank matrix they do not.', rests: 'Frieze, Kannan and Vempala (2004): expected error at most the best rank-r error plus r/k (Fig. 4).' },
  { part: '05', claim: 'Low-rank QML was dequantized; sparse high-rank problems, simulation, factoring and quantum data were not.', rests: 'The sampling argument needs low rank and classical data. The remaining gaps can be ten or more powers of ten (Fig. 5).' },
  { part: '06', claim: 'A fair baseline uses the same input, the best classical algorithm and the whole cost.', rests: 'Loading and readout can erase a speedup that the solve alone shows (Fig. 6).' },
  { part: '07', claim: 'The line runs between low-rank classical data and everything else, and it is still moving.', rests: 'Each side has open questions (Fig. 7).' },
]

export default function DequantizationChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('dequantization', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="dequantization"
        title="Dequantization and Honest Baselines"
        lede="In 2017 a quantum algorithm for recommendation systems was reported to be exponentially faster than any known classical one. In 2018 a classical algorithm matched its dependence on the size of the data. This chapter explains how, what that did and did not change, and how to compare a quantum algorithm with a classical one fairly."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>State what the quantum recommendation algorithm computes, and the input it assumes.</li>
            <li>Explain what Tang&apos;s classical algorithm matches and what it pays for it.</li>
            <li>Perform length-squared sampling by hand and say why it is the classical counterpart of state preparation.</li>
            <li>Explain why a few sampled rows approximate a low-rank matrix, and why this fails at full rank.</li>
            <li>Name speedups that dequantization reaches and ones it does not, with their conditions.</li>
            <li>Write an honest classical baseline for a claimed quantum speedup.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-recommendation') && (
      <Part
        id="part-recommendation"
        index={1}
        eyebrow="The quantum claim"
        title="Recommend a good item without reading the whole matrix"
        lede="Kerenidis and Prakash (2017) gave a quantum algorithm that samples a recommendation in time polylogarithmic in the size of the preference matrix."
      >
        <Split>
        <Prose>
          <p>
            A recommendation system stores a <b>preference matrix</b> A. Row i
            is user i, column j is item j, and the entry <Aij /> says how much
            user i likes item j. A service with a million users and a million
            items has a <Ten e={6} /> × <Ten e={6} /> matrix: <Ten e={12} />{' '}
            entries. Most are unknown, because each user has rated only a few
            items.
          </p>
          <p>
            The working assumption is that A is close to <b>low rank</b>. The
            rank of a matrix is the number of independent rows it has. Low rank
            here means that every user&apos;s row is close to a combination of a
            few k &quot;taste&quot; rows, with k much smaller than the number of
            users or items. In Fig. 1 there are three tastes, so the 24 rows are
            built from 3.
          </p>
          <p>
            Kerenidis and Prakash (posted 2016, published 2017) asked for less
            than a full answer. Given
            a user i, return one item j sampled with probability proportional to
            the square of entry (i, j) in a rank-k approximation of A. A sample
            from that row is very likely to be an item the user likes.
          </p>
          <p>
            Their quantum algorithm does this in time
          </p>
          <MathText value="O\big(\mathrm{poly}(k)\,\mathrm{polylog}(mn)\big)" block />
          <p>
            for an m × n matrix. poly(k) means a power of k, and polylog(mn)
            means a power of log(mn). The best
            classical algorithms known at the time computed a low-rank
            approximation first, which takes time at least proportional to the
            number of known entries. That gap, a power of a logarithm against
            something polynomial in the size, was an exponential speedup.
          </p>
          <p>
            The claim has one assumption that matters for the rest of this
            chapter. The algorithm needs a <b>data structure</b> that prepares
            the quantum state of any row of A quickly: the state with amplitude{' '}
            <Aij />/<Ai /> on |j⟩. Building that structure touches every known
            entry once. After that, each query is fast.
          </p>
        </Prose>

        <Figure
          id="matrix"
          label="A preference matrix with three tastes"
          caption="24 users (rows) by 15 items (columns); darker means a stronger preference. Every row is a multiple of one of three taste rows, so the rank is 3. Switch to Half observed: a real service sees only some entries. Move the user slider and read which five items that user's taste likes, and how many of them the user has actually rated."
        >
          <DeqPreferenceMatrix />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How big is polylogarithmic?"
          question={<>A service has m = n = <Ten e={6} />. Compare the number of entries with log₂(mn) and with k · log₂(mn)² for k = 10.</>}
          steps={[
            { do: <>mn = <Ten e={12} /> entries.</>, why: <>Reading each once costs <Ten e={12} /> steps.</> },
            { do: <>log₂(<Ten e={12} />) = 39.86.</>, why: '12 × log₂(10) = 12 × 3.32.' },
            { do: <>k · log₂(mn)² = 10 × 39.86² = 15,891, about <Ten e={4.2} />.</>, why: 'One concrete power of a logarithm, used as a stand-in for polylog in Fig. 2.' },
          ]}
          answer={<p>About <Ten e={4} /> against <Ten e={12} />. The stand-in is not the paper&apos;s exact bound, which is stated only as poly(k) polylog(mn); the point is the shape. A cost that grows like a power of log(mn) barely moves when the matrix grows a millionfold.</p>}
        />

        <Rail>
          <Takeaway>
            Kerenidis and Prakash sample an item from a user&apos;s row of a
            low-rank approximation of A in time poly(k) polylog(mn), given a data
            structure that prepares rows of A as quantum states.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="The algorithm returns one sampled item, not the full row of recommendations. Why is that enough for a recommendation system, and why does it matter for the running time?"
          answer="A service shows a user a few items, so a sample that is likely to be a liked item is what it needs. Writing out a whole row would take n steps, which is linear in the size. Returning one sample is what lets the cost stay polylogarithmic."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-tang') && (
      <Part
        id="part-tang"
        index={2}
        eyebrow="The classical answer"
        title="Tang matched the dependence on size"
        lede="Ewin Tang (posted 2018, published 2019) gave a classical algorithm that samples the same kind of recommendation in time polylogarithmic in mn, given classical sampling access to A."
      >
        <Split>
        <Prose>
          <p>
            Tang (posted in 2018, published at STOC 2019) asked what a classical
            algorithm can do
            if it gets an input as strong as the quantum data structure. The
            answer is <b>sample and query access</b>: the classical algorithm
            can read any entry <Aij />, read any row norm <Ai />, and draw a
            random row or entry with probability proportional to its square
            (also called ℓ<sub>2</sub>-norm sampling). Part 03
            makes this precise. The same tree of partial sums that the quantum
            data structure is built from gives these samples classically.
          </p>
          <p>
            With that access, Tang&apos;s algorithm outputs a sample from a
            user&apos;s row of a low-rank approximation in time
          </p>
          <MathText value="\tilde O\!\left(\frac{\|A\|_F^{24}}{\sigma^{24}\,\varepsilon^{12}\,\eta^{6}}\cdot\frac{\|A_i\|^2}{\|D_i\|^2}\cdot\log(mn)\right)" block />
          <p>
            from Section 1.3 of the paper. <AF /> is the Frobenius norm, the
            square root of the sum of the squares of all entries. ε is the
            precision. σ is a threshold on the singular values (the factors by
            which A stretches its principal directions; directions stretched
            less than σ are dropped). η is an error parameter that the paper
            treats as a constant. The tilde hides logarithmic factors.
            D<sub>i</sub> is user i&apos;s row of the low-rank approximation;
            the middle fraction is about 1 for a typical user, and it is dropped
            below.
          </p>
          <p>
            Section 1.3 also says to think of σ as about <AF />/√k for a rank-k
            approximation. Then the first fraction is k<sup>12</sup>, so the cost
            is about k<sup>12</sup> ε<sup>−12</sup> log(mn): a polynomial of
            degree 12 in k and 12 in 1/ε (and 6 in 1/η, held fixed). The abstract
            states it only as poly(k) log(mn).
          </p>
          <p>
            The dependence on size is log(mn), the same as the quantum
            algorithm. So the <b>exponential</b> separation disappears: with
            the same kind of input, the classical algorithm is only
            polynomially slower. Turning a quantum algorithm into a classical
            one like this is called <b>dequantization</b>. Later work, starting
            with Chia et al. (2020) in part 05, lowered these exponents.
          </p>
          <p>
            Polynomially slower can still be very slow. Fig. 2 plots the three
            costs. At k = 10 and ε = 0.1, Tang&apos;s algorithm needs about{' '}
            <Ten e={25.6} /> operations, more than reading all <Ten e={12} />{' '}
            entries of a million by million matrix.
          </p>
        </Prose>

        <Figure
          id="scaling"
          label="Three costs against the size of the matrix"
          caption="Operations against the number of entries mn, both on powers of ten. Dashed: reading every entry. Cyan: the quantum algorithm, with k · log₂(mn)² standing in for its stated poly(k) polylog(mn). Coloured: Tang's k¹² ε⁻¹² log₂(mn). Both sampling curves are almost flat in size. Drag k and pick ε: Tang's line moves up or down by powers of ten, and it drops below the dashed line only past the marked crossover."
        >
          <DeqScaling />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="When Tang beats reading the matrix"
          question={<>At k = 10 and ε = 0.1, compare Tang&apos;s cost with reading a <Ten e={6} /> × <Ten e={6} /> matrix, then find the size at which the two are equal.</>}
          steps={[
            { do: <>k<sup>12</sup> ε<sup>−12</sup> = <Ten e={12} /> × <Ten e={12} /> = <Ten e={24} />.</>, why: 'Twelfth powers of 10 and of 1/0.1.' },
            { do: <>Times log₂(mn) = 39.86 gives about <Ten e={25.6} />.</>, why: 'log₁₀(39.86) = 1.6.' },
            { do: <>Write x = log₁₀(mn). Reading costs <Ten e="x" />; Tang costs <Ten e={24} /> × 3.32x. They are equal when x = 24 + log₁₀(3.32x), which gives x = 25.9.</>, why: 'log₂(mn) = 3.32x. Try x = 26 on the right, then put the result back in once.' },
          ]}
          answer={<p>At this rank and precision, Tang&apos;s algorithm is cheaper than reading the matrix only for matrices with more than about <Ten e={25.9} /> entries. The result is a statement about scaling, and it settled a complexity question; it is not a fast recommender at today&apos;s sizes. Later work lowered the exponents a great deal (part 05).</p>}
        />

        <Rail>
          <Trap
            claim="Dequantization showed that the quantum recommendation algorithm is useless."
            truth="It showed that the exponential separation came from the input model, not from quantum mechanics: given comparable access, a classical algorithm has the same dependence on size. A polynomial gap in rank and precision remains, and its size depends on the parameters."
          />
          <Takeaway>
            With sample and query access to A, Tang&apos;s classical algorithm
            costs about k<sup>12</sup> ε<sup>−12</sup> log(mn). Same dependence
            on size as the quantum algorithm, polynomially worse in rank and
            precision.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Tang's algorithm and the quantum one both scale like log(mn). Does that mean both run in a few microseconds on a large matrix?"
          answer="No. Both assume a data structure already built, which costs time proportional to the number of entries. And the factors in rank and precision can be enormous: k¹² ε⁻¹² is 10²⁴ at k = 10 and ε = 0.1. log(mn) describes how the cost grows with size, not how large it is."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-sq-access') && (
      <Part
        id="part-sq-access"
        index={3}
        eyebrow="Sampling access"
        title="Draw a row by its squared length, then an entry by its square"
        lede="Length-squared sampling gives a classical algorithm the same kind of randomness that measuring a prepared state gives a quantum one."
      >
        <Split>
        <Prose>
          <p>
            Write <Ai />² for the squared length of row i, the sum of the
            squares of its entries, and <AF />² for the sum over all rows: the
            squared <b>Frobenius norm</b>. <b>Length-squared sampling</b> draws
            row i with probability
          </p>
          <MathText value="p_i = \frac{\|A_i\|^2}{\|A\|_F^2}" block />
          <p>
            and then, inside that row, draws entry j with probability{' '}
            <Aij />²/<Ai />². The two steps together draw entry (i, j) with
            probability <Aij />²/<AF />²: each entry by its share of the whole
            matrix&apos;s squared size.
          </p>
          <p>
            Compare a quantum computer. The data structure of part 01 prepares
            the state of row i, with amplitude <Aij />/<Ai /> on |j⟩. Measuring
            it gives j with probability <Aij />²/<Ai />² (see{' '}
            <LessonLink id="probability_for_quantum" /> for the Born rule). That
            is exactly the second step. Preparing a superposition over rows
            weighted by <Ai />/<AF /> and measuring gives the first.
          </p>
          <p>
            A classical computer can do both steps fast with a binary tree of
            partial sums. Each leaf holds <Aij />². Each node holds the sum of
            its children. To sample, start at the root and go left or right in
            proportion to the two sums, which takes about log₂(n) steps. The
            quantum data structure of Kerenidis and Prakash stores the same
            sums. So the fair classical rival to &quot;the data is already in
            quantum-accessible memory&quot; is &quot;the data is already in this
            tree&quot;.
          </p>
        </Prose>

        <Figure
          id="lengthsq"
          label="Length-squared sampling on a 5 by 4 matrix"
          caption={<>Each row shows its squared length <Ai />² and its probability out of <AF />² = 64. Under each entry: how many of 1,000 seeded two-step draws landed there, then the prediction 1,000 · <Aij />²/64. Press Draw again for a new seed. The counts scatter around the predictions; a zero entry is never drawn, and row 2, with squared length 1, is expected only about 16 times.</>}
        >
          <DeqLengthSquared />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Sampling by hand"
          question="Rows of A are (3, 4, 0, 0), (1, 0, 0, 0), (0, 2, 1, 2), (2, 2, 1, 0), (0, 0, 4, 2). What is the probability of drawing entry (1, 2)?"
          steps={[
            { do: <>Squared lengths: 25, 1, 9, 9, 20. Sum <AF />² = 64.</>, why: '3² + 4² = 25, and so on.' },
            { do: 'Row 1 is drawn with probability 25/64 = 0.39.', why: <>p<sub>1</sub> = ‖A<sub>1</sub>‖²/<AF />².</> },
            { do: 'Inside row 1, column 2 is drawn with probability 16/25.', why: <>A<sub>12</sub>² = 16 out of 25.</> },
            { do: '25/64 × 16/25 = 16/64 = 0.25.', why: 'The row length cancels.' },
          ]}
          answer={<p>A quarter, which is A<sub>12</sub>²/<AF />² = 16/64. In Fig. 3 with seed 1, row 1 is drawn 406 times out of 1,000 (predicted 391) and entry (1, 2) 267 times (predicted 250).</p>}
        />

        <Rail>
          <Trap
            claim="Sampling access is a classical cheat that a quantum algorithm does not get."
            truth="It is the same assumption. The quantum algorithm needs the partial sums stored so it can prepare row states; the classical algorithm uses the same sums to draw samples. Giving the quantum side the structure and the classical side only entry lookups compares two different inputs."
          />
          <Takeaway>
            Length-squared sampling draws row i with probability{' '}
            <Ai />²/<AF />² and then entry j with probability <Aij />²/<Ai />².
            It is what measuring a prepared row state gives, done classically
            from a tree of sums.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="From the same tree of sums, a classical computer can read any entry exactly, and a quantum computer can prepare a row state. Which one gets the whole row cheaply?"
          answer="Neither. Reading a whole row takes n lookups classically, and learning a whole row state takes many measurements. Each side gets single entries or single samples quickly, which is why both algorithms are built from samples and a few exact lookups."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-low-rank') && (
      <Part
        id="part-low-rank"
        index={4}
        eyebrow="Low rank"
        title="A few rows drawn by their length capture a low-rank matrix"
        lede="If A is close to rank r, the span of a few length-squared sampled rows contains almost all of it. This is the fact Tang's algorithm rests on."
      >
        <Split>
        <Prose>
          <p>
            Take k rows of A drawn by length-squared sampling. Their{' '}
            <b>span</b> is every combination of those rows. Project each row of
            A onto that span, meaning replace it by its closest point in the
            span, and measure what is left over: the share of <AF />² outside
            the span. That share is the <b>error</b>. 0 means the k rows
            capture all of A.
          </p>
          <p>
            Frieze, Kannan and Vempala (2004) proved that, with k
            length-squared rows, the span contains a rank-r matrix whose
            expected error is at most
          </p>
          <MathText value="\frac{\|A - A_r\|_F^2}{\|A\|_F^2} + \frac{r}{k}" block />
          <p>
            where A<sub>r</sub> is the best rank-r approximation of A. The
            first term is
            what no rank-r matrix can capture, small when A is close to rank r.
            The second falls like 1/k and does not depend on the size of A.
            That is why a sample of fixed size works on a matrix of any size.
          </p>
          <p>
            Fig. 4 tests this on a 200 × 60 matrix of five tastes with 10%
            noise. The tastes differ in popularity: 104, 52, 26, 12 and 6
            users. The rare tastes belong to heavy users with longer rows, so
            each taste carries about a fifth of ‖A‖_F². Length-squared sampling
            draws each taste by its share. <b>Uniform sampling</b>, which picks
            every row with the same probability, draws by headcount
            and keeps missing the rare ones.
          </p>
          <p>
            Switch to the full-rank matrix: Gaussian rows with the same
            weights, rank 60. Now every new row adds only its own direction, and
            30 rows leave 0.410 of the matrix uncaptured. No sampling scheme
            can fix that. A full-rank matrix has no small set of rows that
            stands for the rest.
          </p>
        </Prose>

        <Figure
          id="rowspace"
          label="Share of the matrix missed after sampling k rows"
          caption={<>200 users by 60 items. Each curve is the mean over 40 seeded runs of the share of <AF />² outside the span of k sampled rows. Solid: length-squared sampling. Dashed: uniform sampling. Dotted, on the rank 5 matrix only: the Frieze-Kannan-Vempala bound. Drag k. On the rank 5 matrix the solid curve falls quickly towards the noise; on the full-rank matrix both curves fall only slowly.</>}
        >
          <DeqRowSpace />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Reading Fig. 4"
          question="On the rank 5 matrix, compare length-squared and uniform sampling at k = 10 and k = 30, and check the bound at k = 10."
          steps={[
            { do: 'k = 10: length-squared leaves 0.124, uniform 0.313.', why: 'Uniform draws the 6-user taste with probability 0.03 per row.' },
            { do: 'k = 30: 0.027 against 0.096.', why: 'Both improve; length-squared is still more than three times better.' },
            { do: 'The best rank-5 error is 0.043, so the bound at k = 10 is 0.043 + 5/10 = 0.543.', why: 'The bound holds, and is loose by a factor of four here.' },
            { do: 'Full rank, k = 30: 0.410 length-squared, 0.454 uniform.', why: 'The best rank-5 error is 0.727, so the bound says nothing useful.' },
          ]}
          answer={<p>Low rank and length-squared sampling together give a small error with a few rows. Remove either and the error stays large: uniform sampling misses heavy rows, and full rank leaves nothing for a few rows to capture.</p>}
        />

        <Rail>
          <Trap
            claim="Dequantization works because classical sampling is secretly as powerful as a quantum computer."
            truth="It works because of low rank. For a low-rank matrix a few sampled rows describe the whole thing, so a classical algorithm can work in a space of size about k instead of m × n. For a sparse matrix of high rank, nothing of the kind is known."
          />
          <Takeaway>
            For A close to rank r, k length-squared rows span a rank-r
            approximation with error at most the best rank-r error plus r/k,
            whatever the size of A. At full rank the r/k term never becomes
            small.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="The bound has r/k and no m or n. Why is the absence of m and n the key to a polylogarithmic algorithm?"
          answer="Because the number of rows needed depends only on the rank and the precision, not on how many users or items there are. Each sample costs about log(mn) with the tree of sums. So the whole algorithm costs a polynomial in r and 1/ε times log(mn)."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-what-survives') && (
      <Part
        id="part-what-survives"
        index={5}
        eyebrow="What survives"
        title="Low-rank speedups fell; others did not, and gaps remain"
        lede="The same technique dequantized a family of low-rank quantum machine learning algorithms. It does not reach sparse high-rank problems, simulation, factoring or quantum data."
      >
        <Split>
        <Prose>
          <p>
            After the recommendation result the technique spread. Gilyén,
            Lloyd and Tang (2018) dequantized low-rank linear regression.
            Chia, Gilyén, Li, Lin, Tang and Wang (2020) gave a framework: many
            quantum algorithms apply a function to the singular values of a
            matrix (quantum singular value transformation), and for low-rank
            matrices with sample and query access the same can be done
            classically, polynomially slower. Principal component analysis and
            several supervised and unsupervised learning proposals fell in
            this way. <LessonLink id="quantum_machine_learning" /> covers the
            algorithms themselves.
          </p>
          <p>
            Four kinds of speedup are <b>not</b> reached by these methods.
          </p>
          <ul>
            <li><b>Sparse, high-rank linear algebra.</b> <LessonLink id="hhl_algorithm" /> on a sparse, well-conditioned matrix uses sparsity, not low rank. Matrix inversion in that setting is BQP-complete (Harrow, Hassidim and Lloyd 2009). BQP is the class of problems a quantum computer solves efficiently, and BQP-complete means among the hardest of them, so an efficient classical algorithm for it would simulate any quantum computation efficiently.</li>
            <li><b>Hamiltonian simulation.</b> Simulating the dynamics of a local quantum system is also BQP-complete; see <LessonLink id="hamiltonian_simulation" />.</li>
            <li><b>Factoring.</b> Shor&apos;s algorithm has no data matrix to sample at all. Its speedup rests on there being no fast classical factoring algorithm, which is widely believed but not proved.</li>
            <li><b>Learning from quantum data.</b> When the input is a quantum state from an experiment, there is no classical tree of sums to sample from. Exponential separations in the number of experiments are proved here (for example Huang, Kueng and Preskill 2021).</li>
          </ul>
          <p>
            &quot;Not dequantized&quot; is not &quot;proved faster&quot;. The
            first two rest on the assumption that BQP is larger than BPP, the
            class a classical computer with random numbers solves efficiently.
            Factoring rests on the absence of a fast classical algorithm. And
            for what was dequantized, a polynomial gap remains. Bakshi and Tang
            (2024) give a classical singular value transformation costing about
            d<sup>11</sup>k<sup>2</sup>/ε<sup>2</sup> for a degree-d polynomial,
            where the quantum one costs about d√k/ε after loading. Here k is
            the <b>stable rank</b> <AF />²/‖A‖², which is at most the rank (‖A‖
            is the largest singular value). Fig. 5 shows how large that gap can
            be.
          </p>
        </Prose>

        <Figure
          id="gap"
          label="The polynomial gap after dequantization"
          caption="Operations, as powers of ten with constants and log factors dropped, for applying a degree-d polynomial to a rank-k matrix. Cyan: quantum singular value transformation, d√k/ε, after the data is loaded. Coloured: Bakshi and Tang (2024), d¹¹k²/ε². Grey: the previous classical bound they quote, from Chia et al. (2020), d²²k³/ε⁶. None depends on the matrix size. Drag d and k and pick ε: the gap is polynomial and can still be many powers of ten."
        >
          <DeqGap />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How big a polynomial gap is"
          question="Take d = 10, k = 10 and ε = 0.1. Compute the three costs in Fig. 5."
          steps={[
            { do: <>Quantum: 10 × √10 / 0.1 = 316, about <Ten e={2.5} />.</>, why: 'd√k/ε.' },
            { do: <>Bakshi and Tang: <Ten e={11} /> × <Ten e={2} /> / <Ten e="−2" /> = <Ten e={15} />.</>, why: 'd¹¹k²/ε².' },
            { do: <>Previous bound: <Ten e={22} /> × <Ten e={3} /> / <Ten e="−6" /> = <Ten e={31} />.</>, why: 'd²²k³/ε⁶.' },
          ]}
          answer={<p>The 2024 classical algorithm cut 16 powers of ten from the previous bound, and still sits 12.5 powers of ten above the quantum cost at these parameters. Polynomial, but not small. These are upper bounds with constants dropped, so they compare how costs scale, not measured running times.</p>}
        />

        <Rail>
          <Trap
            claim="Dequantization showed that quantum machine learning has no speedups."
            truth="It removed exponential speedups for low-rank problems on classical data under sample and query access. Polynomial gaps remain there, and sparse high-rank problems, simulation, factoring and learning from quantum data are untouched by it."
          />
          <Takeaway>
            Low-rank QML on classical data was dequantized to within a
            polynomial. HHL on sparse well-conditioned matrices, Hamiltonian
            simulation, factoring and learning from quantum data were not. The remaining
            polynomial gaps can be large.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Why does the dequantization argument not apply to HHL on a sparse matrix of full rank?"
          answer="The argument replaces the matrix by the span of a few sampled rows, which only works when a few rows describe the whole matrix, that is, when it is close to low rank. A sparse matrix of full rank has no such small description, and the BQP-completeness of the problem says that a classical method for it would simulate every quantum computation."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-baselines') && (
      <Part
        id="part-baselines"
        index={6}
        eyebrow="Baselines"
        title="Compare with the best classical algorithm, on the same input, end to end"
        lede="A claimed speedup is a comparison. It is honest only if both sides solve the same problem from the same input and pay for everything."
      >
        <Split>
        <Prose>
          <p>
            The recommendation story gives a checklist for any claimed quantum
            speedup.
          </p>
          <ol>
            <li><b>Same input model.</b> If the quantum algorithm assumes a state-preparation structure, give the classical one sample and query access to the same data.</li>
            <li><b>Best known classical algorithm.</b> Compare with the strongest classical method for the same output, including randomised and sampling methods, not a textbook method chosen because it is slow.</li>
            <li><b>Same output.</b> A quantum algorithm that returns a state, or one sample, is not solving &quot;output the vector&quot;. Compare like with like.</li>
            <li><b>End-to-end cost.</b> Count loading the data, the run, the repetitions needed to read out the answer, and error correction overhead.</li>
            <li><b>Realistic sizes and constants.</b> Asymptotic exponents hide constants. Estimate wall-clock time at the sizes where the method would be used.</li>
          </ol>
          <p>
            Fig. 6 applies items 3 and 4 to a sparse linear system. It uses a
            simple cost model with constants dropped, not a published bound. Classical conjugate gradient costs
            about N s √κ log(1/ε) for an N × N matrix with s nonzeros per row
            and condition number κ (the ratio of largest to smallest singular
            value). In the model, one quantum solve costs about s κ log(N)
            log(1/ε). Loading
            the right-hand side costs about N. Reading out one expectation value
            needs about 1/ε repetitions; reading every entry of the solution
            needs about N/ε<sup>2</sup>.
          </p>
          <p>
            The result depends on what is read out. One number, at N ={' '}
            <Ten e={6} /> and κ = 100, favours the quantum side. Every entry erases the
            advantage at any size. <LessonLink id="hhl_algorithm" /> goes
            through these conditions for HHL in detail.
          </p>
        </Prose>

        <Figure
          id="endtoend"
          label="End-to-end cost of a sparse linear system"
          caption="Operations as powers of ten, in a cost model with constants dropped (s = 10, ε = 0.01). Coloured: classical conjugate gradient. Cyan: quantum, loading plus one solve times the repetitions readout needs. Drag N, pick κ and pick what must be read out. With one number the quantum bar is shorter for large N and small κ; with every entry it is longer at every size."
        >
          <DeqEndToEnd />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="One number against every entry"
          question={<>N = <Ten e={6} />, s = 10, κ = 100, ε = 0.01. Compare classical and quantum costs for one expectation value and for every entry.</>}
          steps={[
            { do: <>Classical: <Ten e={6} /> × 10 × 10 × log₂(100) = 6.6 × <Ten e={8} />.</>, why: 'N s √κ log₂(1/ε), with log₂(100) = 6.64.' },
            { do: <>One quantum solve: 10 × 100 × 19.9 × 6.64 = 1.3 × <Ten e={5} />.</>, why: 's κ log₂(N) log₂(1/ε), with log₂(10⁶) = 19.9.' },
            { do: <>One number: <Ten e={6} /> + 1.3 × <Ten e={5} /> × 100 = 1.4 × <Ten e={7} />.</>, why: 'Loading plus 1/ε = 100 repetitions.' },
            { do: <>Every entry: 1.3 × <Ten e={5} /> × <Ten e={10} /> = 1.3 × <Ten e={15} />, plus loading.</>, why: 'N/ε² = 10¹⁰ repetitions.' },
          ]}
          answer={<p>For one number the quantum model is about 47 times cheaper; for every entry it is about two million times more expensive. Same algorithm, same matrix: the output asked for decides the verdict.</p>}
        />

        <Rail>
          <RealWorld title="How the recommendation case was settled">
            The quantum paper compared against classical algorithms that
            read the whole matrix. Tang compared against the same input the
            quantum algorithm assumed. Only the second comparison was about
            quantum mechanics rather than about the input.
          </RealWorld>
          <Takeaway>
            An honest baseline: the same input model, the best classical
            algorithm, the same output, the full cost from loading to readout,
            and realistic sizes.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="A paper reports a quantum algorithm that is polylogarithmic in N and compares it with a classical algorithm that is linear in N. Which two questions from the checklist do you ask first?"
          answer="Does the quantum algorithm assume the data is already loaded into a state-preparation structure (and does the classical side get the matching sampling access)? And what is the output: if it is a quantum state or a sample, how many repetitions does reading out the needed answer take, and is that included?"
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-open-field') && (
      <Part
        id="part-open-field"
        index={7}
        eyebrow="The open field"
        title="Where the line is today"
        lede="The current picture, stated with its conditions. It has changed several times since 2018, and it will change again."
      >
        <Split>
        <Prose>
          <p>
            On one side of the line are problems where the input is classical
            data with a low-rank structure, and where the quantum algorithm
            outputs samples or a few numbers: recommendation, low-rank
            regression, principal components, many singular value
            transformations. Here, under sample and query access, classical
            algorithms are within a polynomial of the quantum ones. Whether a
            practical quantum advantage remains depends on how large that
            polynomial is at real parameters, which is still being worked out.
          </p>
          <p>
            On the other side are problems with no small description that
            sampling can exploit: sparse matrices of high rank, the dynamics of
            local quantum systems, and data that arrives as quantum states. Here
            no dequantization is known, and for the first two a classical
            algorithm would imply BQP = BPP, which is widely believed false.
          </p>
          <p>
            Between them are questions without answers. Which input model is
            fair when data really is classical and must be loaded? Are the
            remaining polynomial gaps tight, or can classical algorithms close
            them further? Which learning tasks on classical data keep an
            exponential speedup? The open questions at the end of the lesson,
            stated as of 2026, take these up.
          </p>
        </Prose>

        <Figure
          id="landscape"
          label="Dequantized, and not"
          caption="Six problems sorted by what is known today. Left: speedups that classical algorithms with sample and query access match within a polynomial. Right: speedups no known dequantization reaches. Pick one to read the result it rests on and the condition attached to it. The figure states the literature; nothing in it is computed."
        >
          <DeqLandscape />
        </Figure>
        </Split>

        <Split lean>
        <Rail>
          <Trap
            claim="A problem that has not been dequantized has a proven quantum speedup."
            truth="Only a few separations are proved outright, mostly for quantum data or in query and oracle models. The others depend on complexity assumptions such as BQP being larger than BPP, or simply on no classical algorithm having been found yet."
          />
        </Rail>
        <Rail>
          <Takeaway>
            Low rank plus classical data plus sampling access: dequantized to
            within a polynomial. Sparse high rank, local dynamics and quantum
            data: not dequantized, with speedups that rest on standard
            assumptions or, for quantum data, on proofs.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="A new quantum algorithm works on a dense classical matrix that is close to rank 20 and outputs one sample. What do you expect a classical rival to look like?"
          answer="A Tang-style algorithm: length-squared sampling from a tree of partial sums, a small sketch whose number of rows is a polynomial in the rank and in 1/ε, and a sample drawn from the reconstructed row. Its cost should be polylogarithmic in the size and polynomially worse in rank and precision."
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
        lede="Seven claims, each next to the part and the reason that supports it."
      >
        <Split>
        <ProtocolRecap
          caption="The claims of this chapter, in part order."
          rows={RECAP}
        />

        <Rail>
          <Takeaway>
            The exponential speedup of quantum recommendation came from its
            input model. Given the same access, a classical algorithm matches
            its dependence on size, because a low-rank matrix is captured by a
            few rows drawn by length.
          </Takeaway>
          <SelfCheck
            question="In one sentence: what does an honest classical baseline for a quantum algorithm need?"
            answer="The same input model and output, the best known classical algorithm, and the full cost including loading and readout, compared at realistic sizes."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The Advanced Algorithms course ends here. The lab below samples rows by length, builds a toy recommender from them and compares the published costs. The course capstone, the <Link to="/projects/vqe-ground-state-chemistry" className="lesson-link">VQE ground state project</Link>, applies this lesson's test to a variational result: same input, best classical method, full cost. A related project, the <Link to="/projects/hhl-linear-systems" className="lesson-link">HHL linear systems project</Link>, solves a small system and tests every condition its speedup needs. The open questions below are stated as of 2026.</>}
        settled={[
          'State what the quantum recommendation algorithm computes and the data structure it assumes.',
          'Explain what Tang\'s algorithm matches, and its cost in rank and precision.',
          'Perform length-squared sampling and relate it to measuring a prepared state.',
          'Explain why a few sampled rows capture a low-rank matrix and not a full-rank one.',
          'Write an honest baseline: same input, best classical, same output, full cost.',
        ]}
        deferred={[
          {
            k: 'The singular value transformation framework',
            v: 'The general classical algorithm of Chia, Gilyén, Li, Lin, Tang and Wang (2020) and its improvement by Bakshi and Tang (2024) were quoted, not derived. Both build on the sampling step of part 03.',
          },
          {
            k: 'Quantum data',
            v: <>Learning from quantum experiments has proved exponential separations. Part 05 named the result; its proofs use different tools from this chapter. The machine learning course applies the same honest test to quantum models in <LessonLink id="quantum_kernels_and_qsvm" /> and <LessonLink id="quantum_neural_networks" />.</>,
          },
          {
            k: 'Practical benchmarks',
            v: 'Measured running times of quantum-inspired classical algorithms against standard numerical methods are a separate question from their asymptotic cost, and part 02 showed they can lose at today\'s sizes.',
          },
          {
            k: 'Further reading',
            v: 'Tang, "A quantum-inspired classical algorithm for recommendation systems", STOC 2019; Kerenidis and Prakash, "Quantum recommendation systems", ITCS 2017; Aaronson, "Read the fine print", Nature Physics 11, 291 (2015).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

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
import ShSurprise from './figures/ShSurprise.jsx'
import ShBinary from './figures/ShBinary.jsx'
import ShTree from './figures/ShTree.jsx'
import ShChain from './figures/ShChain.jsx'
import ShVenn from './figures/ShVenn.jsx'
import ShRelative from './figures/ShRelative.jsx'
import ShText from './figures/ShText.jsx'
import ShProcessing from './figures/ShProcessing.jsx'
import './chapters.css'

/**
 * Shannon Entropy, the first lesson of QTM 04, Classical and Quantum
 * Information Theory (AICTE syllabus line: "Classical information theory:
 * Shannon entropy").
 *
 * It teaches the classical quantities the rest of the course takes for
 * granted, in the notation the Quantum Entropy chapter already uses: H(X) in
 * bits, log base 2, I(X:Y) with a colon. Follows Cover and Thomas, Elements
 * of Information Theory, 2nd ed., Sections 2.1 to 2.8 and 5.6, and Nielsen
 * and Chuang, Sections 11.1 and 11.2.
 *
 * Eight parts on four pages:
 *
 *  - 01 surprise, −log₂ p, and why a logarithm: independent surprises add.
 *  - 02 entropy as average surprise; h(p); 0 ≤ H ≤ log₂ n.
 *  - 03 entropy as the average number of yes or no questions (Huffman).
 *  - 04 joint and conditional entropy, and the chain rule.
 *  - 05 mutual information.
 *  - 06 relative entropy: the cost of the wrong tree, and not a distance.
 *  - 07 entropy in practice: text, a qubit's outcomes, data processing.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/info/shannon.js; the chapter test pins them.
 */

const FIGURES = ['surprise', 'binary', 'tree', 'chain', 'venn', 'relative', 'text', 'processing']

const RECORD = [
  { k: 'Assumes', v: <>Probabilities, means and joint tables from <LessonLink id="probability_for_quantum" />. The qubit example in part 07 uses the Born rule from <LessonLink id="postulates_and_dirac" />.</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'The surprise of an outcome of probability p is −log₂ p bits.', rests: 'A logarithm is the only choice that makes the surprises of independent outcomes add. Three fair coins all heads: 3 bits (Fig. 1).' },
  { claim: 'Entropy H(X) = −Σ p log₂ p is the average surprise, between 0 and log₂ n.', rests: '0 for a certain outcome, log₂ n for n equal ones. h(0.1) = 0.469 bits (Fig. 2).' },
  { claim: 'H is the least average number of yes or no questions, and the best tree needs fewer than H + 1.', rests: 'Halves: 1.75 questions and 1.75 bits. Skewed: 1.5 questions against 1.357 bits (Fig. 3).' },
  { claim: 'H(X, Y) = H(Y) + H(X | Y), and conditioning never raises entropy.', rests: 'Weather: 1.722 = 1 + 0.722 bits (Fig. 4).' },
  { claim: 'I(X:Y) = H(X) + H(Y) − H(X, Y) is what one variable tells you about the other.', rests: 'A copy flipped one time in ten keeps 0.531 of its 1 bit. Independent variables share 0 (Fig. 5).' },
  { claim: 'Relative entropy D(p ‖ q) is the extra questions a tree built for q costs on p. It is never negative, and it is not symmetric.', rests: 'A uniform tree on Halves costs 2 questions, 0.25 more than H. D = 0.737 one way and 0.531 the other (Fig. 6).' },
  { claim: 'Processing data cannot add information about its source.', rests: 'Two flips of 0.1 in a row: I(X:Y) = 0.531, I(X:Z) = 0.320 bits (Fig. 8).' },
]

export default function ShannonEntropyChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('shannon_entropy', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="shannon_entropy"
        title="Shannon Entropy"
        lede="How much information does a message carry? Claude Shannon's answer, from 1948, is a number in bits computed from probabilities alone. This lesson builds that number, entropy, and the quantities made from it: conditional entropy, mutual information and relative entropy. Every later lesson in the course, quantum ones included, is written in these terms."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Compute the surprise of an outcome and the entropy of a distribution, in bits.</li>
            <li>Say why entropy is the average number of yes or no questions a source needs.</li>
            <li>Build the best question tree for a small source and compare it with H.</li>
            <li>Compute joint and conditional entropy and use the chain rule.</li>
            <li>Compute mutual information and read it from an information diagram.</li>
            <li>Compute a relative entropy and explain why it is not a distance.</li>
            <li>Apply the data processing inequality to a chain of noisy steps.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-surprise') && (
      <Part
        id="part-surprise"
        index={1}
        eyebrow="Surprise"
        title="A rare outcome tells you more"
        lede="What makes one outcome more informative than another?"
      >
        <Split>
        <Prose>
          <p>
            Suppose you learn the result of an experiment. If the result was
            certain in advance, you learned nothing. If it was very unlikely,
            you learned a lot. So the information in an outcome should depend
            only on its probability p, and it should grow as p shrinks.
          </p>
          <p>
            Shannon defined the surprise of an outcome as
          </p>
          <MathText value="\text{surprise}(p) \;=\; -\log_2 p \;=\; \log_2 \frac{1}{p}" display />
          <p>
            The unit is the bit. A fair coin landing heads has p = ½ and a
            surprise of 1 bit. An outcome with p = ¼ has 2 bits, and p = ⅛
            has 3. A certain outcome, p = 1, has a surprise of 0.
          </p>
          <p>
            Why a logarithm? Take two independent outcomes with probabilities
            p and q. Both happen with probability p × q. Learning both should
            tell you exactly what learning each one tells you, added. The
            logarithm turns a product into a sum, log₂ (pq) = log₂ p + log₂ q,
            so −log₂ is the function that makes independent surprises add.
            Base 2 fixes the unit: one bit is the surprise of one fair coin.
          </p>
          <p>
            Set p and q with the two sliders in Fig. 1 and read the surprise of
            each. Before you look at the third number, predict the surprise of
            both outcomes together at p = ¼ and q = ¼: it is 2 + 2 = 4 bits, the
            two added, and never their product.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="surprise"
          label="Surprise against probability"
          caption="The curve is the surprise −log₂ p. It is 0 at p = 1 and grows without limit as p goes to 0. The two dots are two independent outcomes p and q. The readout shows the surprise of both happening, −log₂ (p × q), which always equals the two surprises added."
        >
          <ShSurprise />
        </Figure>

        <Takeaway>
          Surprise = −log₂ p bits. It is 0 for a certain outcome, 1 bit for
          a fair coin, and the surprises of independent outcomes add.
        </Takeaway>

        <Trap
          claim="Information is about what a message means."
          truth="Shannon's information ignores meaning. It depends only on how probable the message was. A random string of letters carries more bits than a familiar sentence of the same length."
        />
        </Rail>
        </Split>

        <Worked
          title="Three coins, and a rare event"
          question="Three fair coins are tossed. What is the surprise of all three landing heads? What is the surprise of an outcome with probability 0.01?"
          steps={[
            { do: 'All heads has probability (½)³ = ⅛.', why: 'Independent coins: multiply.' },
            { do: 'Surprise = log₂ 8 = 3 bits.', why: 'Or add 1 bit per coin: 1 + 1 + 1.' },
            { do: 'Surprise of 0.01 = log₂ 100 = 6.64 bits.', why: 'A one in a hundred event is worth less than seven coins.' },
          ]}
          answer={<p>3 bits for three heads and 6.64 bits for a one in a hundred event.</p>}
        />

        <SelfCheck
          question="A fair six-sided die shows a 4. What is the surprise?"
          answer="p = 1/6, so the surprise is log₂ 6 = 2.585 bits. Every face has the same surprise, because every face has the same probability."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-entropy') && (
      <Part
        id="part-entropy"
        index={2}
        eyebrow="Entropy"
        title="Entropy is the average surprise"
        lede="How much information do you expect from a source before you see its output?"
      >
        <Split>
        <Prose>
          <p>
            A source is anything that produces outcomes x with probabilities
            p(x): a coin, a sensor, a qubit being measured. Call the outcome X.
            The entropy of X is its surprise averaged over the outcomes:
          </p>
          <MathText value="H(X) \;=\; \sum_x p(x)\,\big(-\log_2 p(x)\big) \;=\; -\sum_x p(x)\log_2 p(x)" display />
          <p>
            An outcome with p = 0 never happens, so its term counts as 0.
            Entropy is measured in bits, like surprise.
          </p>
          <p>
            Two facts set the range. If one outcome is certain, H = 0: there
            is nothing to learn. If there are n outcomes, H is at most log₂ n,
            and it equals log₂ n only when all n are equally likely. A fair
            coin has 1 bit and a fair four-sided die 2 bits.
          </p>
          <p>
            For two outcomes with probabilities p and 1 − p, the entropy is
            called the binary entropy, h(p). It is 1 bit at p = ½ and falls to
            0 at p = 0 and p = 1. A coin that lands heads 90% of the time has
            h(0.1) = 0.469 bits: each toss is, on average, less than half as
            informative as a fair one.
          </p>
          <p>
            Drag p in Fig. 2 and watch the readout split h(p) into each
            outcome's probability times its surprise. Before you slide, predict
            which p makes the coin most uncertain: the curve peaks at p = ½.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="binary"
          label="The binary entropy h(p)"
          caption="The curve is h(p) for two outcomes with probabilities p and 1 − p. Drag p. The readout splits h(p) into its two terms: each probability times its surprise. At p = 0.1 the rare outcome has a big surprise (3.32 bits) but happens rarely, so the average is only 0.469 bits. The peak, 1 bit, is at p = ½."
        >
          <ShBinary />
        </Figure>

        <Takeaway>
          H(X) = −Σ p log₂ p, the average surprise. 0 ≤ H ≤ log₂ n, with 0
          for a certain outcome and log₂ n for n equal ones.
        </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="A source with four outcomes"
          question="A source emits a, b, c, d with probabilities ½, ¼, ⅛, ⅛. Find its entropy."
          steps={[
            { do: 'Surprises: 1, 2, 3 and 3 bits.', why: '−log₂ of each probability.' },
            { do: 'H = ½ × 1 + ¼ × 2 + ⅛ × 3 + ⅛ × 3.', why: 'Average the surprise.' },
            { do: 'H = 0.5 + 0.5 + 0.375 + 0.375 = 1.75 bits.', why: 'Add the four terms.' },
          ]}
          answer={<p>1.75 bits, less than the 2 bits four equally likely outcomes would have.</p>}
        />

        <SelfCheck
          question="Can a source with 4 outcomes have an entropy of 2.5 bits?"
          answer="No. The most 4 outcomes can have is log₂ 4 = 2 bits, reached when all four are equally likely."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-questions') && (
      <Part
        id="part-questions"
        index={3}
        eyebrow="Twenty questions"
        title="Entropy counts the questions you must ask"
        lede="How few yes or no questions does it take, on average, to pin down the outcome?"
      >
        <Split>
        <Prose>
          <p>
            Someone draws an outcome from the source, and you must find it by
            asking yes or no questions. Each answer is one bit. A good strategy
            asks first about the most likely outcomes, so common outcomes are
            found quickly and rare ones take longer.
          </p>
          <p>
            For the source ½, ¼, ⅛, ⅛ the best strategy is: &quot;is it a?&quot;
            (found in 1 question half the time), then &quot;is it b?&quot;
            (2 questions), then &quot;is it c?&quot; (3 questions, for c or d).
            The average is ½ × 1 + ¼ × 2 + ⅛ × 3 + ⅛ × 3 = 1.75 questions,
            exactly the entropy. Each outcome needed as many questions as its
            surprise.
          </p>
          <p>
            In general the best tree is found by Huffman&apos;s method (1952):
            merge the two least likely outcomes into one, and repeat. Each
            merge is one question. Its average number of questions L obeys
          </p>
          <MathText value="H(X) \;\le\; L \;<\; H(X) + 1" display />
          <p>
            No strategy can beat H on average. The best one loses less than
            one question, and it matches H exactly when every probability is a
            power of ½. A question tree is the same thing as a code: write 1
            for yes and 0 for no, and each outcome gets a codeword whose length
            is its number of questions. The next lesson,{' '}
            <LessonLink id="channel_coding" />, uses this to show that H is the
            limit of data compression.
          </p>
          <p>
            Fig. 3 opens on Halves, where the tree and H agree. Switch to Skewed
            and read both numbers: the tree needs 1.5 questions while H is only
            1.357 bits, because 0.1 is not a power of ½.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="tree"
          label="The best question tree"
          caption="Each dot on a branch is one yes or no question, and each box is an outcome with its probability. Halves: a takes 1 question, b 2, c and d 3, so the average is 1.75, equal to H. Skewed (0.7, 0.1, 0.1, 0.1): the tree averages 1.5 questions against H = 1.357 bits, because 0.1 is not a power of ½. Fair four: 2 questions each, 2 bits."
        >
          <ShTree />
        </Figure>

        <Takeaway>
          H is the least average number of yes or no questions. The best
          tree needs L with H ≤ L &lt; H + 1, and L = H when every
          probability is a power of ½.
        </Takeaway>

        <Trap
          claim="Six equally likely outcomes need log₂ 6 = 2.585 questions each."
          truth="A question count is a whole number. The best tree asks 2 questions for two of the faces and 3 for the other four, 2.667 on average. Only by asking about many rolls at once does the average per roll approach 2.585."
        />
        </Rail>
        </Split>

        <Worked
          title="A skewed source"
          question="A source emits a with probability 0.7 and b, c, d with 0.1 each. Find H and the average number of questions of the best tree."
          steps={[
            { do: 'H = 0.7 log₂ (1/0.7) + 3 × 0.1 log₂ 10 = 0.360 + 0.997 = 1.357 bits.', why: 'The entropy formula.' },
            { do: 'Huffman merges two of the 0.1s into 0.2, then 0.1 and 0.2 into 0.3, then 0.3 and 0.7.', why: 'Always merge the two smallest.' },
            { do: 'a needs 1 question, one rare symbol 2, the other two 3.', why: 'Depth in the tree.' },
            { do: 'L = 0.7 × 1 + 0.1 × 2 + 0.1 × 3 + 0.1 × 3 = 1.5 questions.', why: 'Average depth.' },
          ]}
          answer={<p>H = 1.357 bits and L = 1.5 questions: within one question of H, as the bound promises.</p>}
        />

        <SelfCheck
          question="Could some clever strategy find the outcome of the Halves source with 1.5 questions on average?"
          answer="No. 1.75 bits is the entropy, and no strategy of yes or no questions can average fewer questions than H."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-joint') && (
      <Part
        id="part-joint"
        index={4}
        eyebrow="Joint and conditional"
        title="What is left once you know the other"
        lede="How much uncertainty about one variable is left once you know the other?"
      >
        <Split>
        <Prose>
          <p>
            Two variables X and Y have a joint distribution p(x, y), a table
            with a row for each x and a column for each y. Their joint entropy
            is the entropy of that whole table:
          </p>
          <MathText value="H(X, Y) \;=\; -\sum_{x, y} p(x, y)\log_2 p(x, y)" display />
          <p>
            The conditional entropy H(X | Y) is the uncertainty about X that
            remains once Y is known, averaged over the values of Y. It obeys
            the chain rule:
          </p>
          <MathText value="H(X, Y) \;=\; H(Y) + H(X \mid Y)" display />
          <p>
            In words: to learn both, learn Y, then learn what Y left unknown
            about X. Two facts follow. H(X | Y) ≤ H(X): on average, learning
            Y never makes you less certain about X. And H(X | Y) = H(X)
            exactly when X and Y are independent.
          </p>
          <p>
            Take X as rain today and Y as rain tomorrow, with the table in
            Fig. 4: each day is rainy half the time, and tomorrow matches today
            80% of the time.
          </p>
          <p>
            Fig. 4 opens on Weather. Switch to Independent and predict H(X | Y)
            first: when Y says nothing about X, conditioning changes nothing, so
            it stays at H(X) = 1 bit.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="chain"
          label="The chain rule"
          caption="A joint table of two bits, X in the rows and Y in the columns. The bar is H(X, Y) long. Its right part, under the lower bracket, is H(Y); the pale left part is H(X | Y). Weather: H(X, Y) = 1.722 = 1 + 0.722 bits. Independent: Y says nothing, so H(X | Y) = H(X) = 1. Copy: Y fixes X, so H(X | Y) = 0."
        >
          <ShChain />
        </Figure>

        <Takeaway>
          H(X, Y) = H(Y) + H(X | Y). Conditioning never raises entropy on
          average, and leaves it unchanged only for independent variables.
        </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="Rain today and tomorrow"
          question="p(rain, rain) = p(dry, dry) = 0.4 and p(rain, dry) = p(dry, rain) = 0.1. Find H(X, Y), H(Y) and H(X | Y)."
          steps={[
            { do: 'H(X, Y) = 2 × 0.4 log₂ 2.5 + 2 × 0.1 log₂ 10 = 1.058 + 0.664 = 1.722 bits.', why: 'Entropy of the four cells.' },
            { do: 'H(Y) = h(0.5) = 1 bit.', why: 'Column sums are 0.5 and 0.5.' },
            { do: 'H(X | Y) = 1.722 − 1 = 0.722 bits.', why: 'The chain rule.' },
            { do: 'Check: given Y, X differs with probability 0.2, and h(0.2) = 0.722.', why: 'The direct definition agrees.' },
          ]}
          answer={<p>Knowing tomorrow&apos;s weather cuts the uncertainty about today&apos;s from 1 bit to 0.722 bits.</p>}
        />

        <SelfCheck
          question="Y is an exact copy of X, a fair bit. What are H(X, Y) and H(X | Y)?"
          answer="The table has two cells of ½, so H(X, Y) = 1 bit. Then H(X | Y) = 1 − 1 = 0: once Y is known, X is known."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-mutual') && (
      <Part
        id="part-mutual"
        index={5}
        eyebrow="Mutual information"
        title="What one variable tells you about another"
        lede="How much does learning one variable tell you about another?"
      >
        <Split>
        <Prose>
          <p>
            The mutual information of X and Y is how much learning Y reduces
            the uncertainty about X:
          </p>
          <MathText value="I(X{:}Y) \;=\; H(X) - H(X \mid Y) \;=\; H(X) + H(Y) - H(X, Y)" display />
          <p>
            The second form shows that it is symmetric: Y tells you as much
            about X as X tells you about Y. It is never negative, it is 0
            exactly when X and Y are independent, and it is at most the smaller
            of H(X) and H(Y).
          </p>
          <p>
            The information diagram in Fig. 5 draws these relations as one bar
            of length H(X, Y). The middle, shared piece is I(X:Y). H(X) is that
            piece plus H(X | Y), and H(Y) is it plus H(Y | X).
          </p>
          <p>
            A noisy copy is the standard example. A fair bit X is sent, and
            the received bit Y is flipped with probability ε. Then
            H(X | Y) = h(ε) and I(X:Y) = 1 − h(ε). This is the binary symmetric
            channel, and 1 − h(ε) turns out to be the most information per use
            it can carry. The <LessonLink id="channel_coding" /> lesson proves
            that.
          </p>
          <p>
            Drag Flip ε in Fig. 5 and watch the middle band. Predict it at ε = 0
            before you look: a perfect copy shares all 1 bit of H(X). At ε = 0.1
            the band shrinks to 0.531 bits.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="venn"
          label="Mutual information of a noisy copy"
          caption="A fair bit X is copied to Y, and the copy is flipped with probability ε. The bar is H(X, Y); the middle band is I(X:Y). At ε = 0 the copy is perfect and the middle is all of H(X), 1 bit. At ε = 0.1 it is 0.531 bits. At ε = 0.5, Y is a fresh coin and the middle vanishes."
        >
          <ShVenn />
        </Figure>

        <Takeaway>
          I(X:Y) = H(X) + H(Y) − H(X, Y). It is symmetric, never negative,
          and 0 exactly for independent variables.
        </Takeaway>

        <Trap
          claim="A 10% error rate leaves 90% of the information."
          truth="The loss is h(0.1) = 0.469 bits, not 0.1 bits, because the receiver does not know which bits were flipped. Each received bit carries 0.531 bits."
        />
        </Rail>
        </Split>

        <Worked
          title="A copy flipped one time in ten"
          question="X is a fair bit and Y is X flipped with probability 0.1. Find I(X:Y)."
          steps={[
            { do: 'H(X) = 1 bit.', why: 'A fair bit.' },
            { do: 'H(X | Y) = h(0.1) = 0.469 bits.', why: 'Given Y, X differs from it with probability 0.1.' },
            { do: 'I(X:Y) = 1 − 0.469 = 0.531 bits.', why: 'I = H(X) − H(X | Y).' },
          ]}
          answer={<p>Each received bit carries 0.531 bits about the sent one: a 10% error rate costs almost half the information.</p>}
        />

        <SelfCheck
          question="X is a fair bit and Y is a second, independent fair bit. What is I(X:Y)?"
          answer="0. H(X, Y) = 2 = H(X) + H(Y), so nothing is shared."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-relative') && (
      <Part
        id="part-relative"
        index={6}
        eyebrow="Relative entropy"
        title="The cost of believing the wrong distribution"
        lede="What does it cost to build your code for the wrong distribution?"
      >
        <Split>
        <Prose>
          <p>
            Suppose a source has distribution p, but you build your question
            tree for a different distribution q. Each outcome then costs about
            −log₂ q(x) questions instead of −log₂ p(x). The extra cost,
            averaged over the real source, is the relative entropy, also
            called the Kullback-Leibler divergence:
          </p>
          <MathText value="D(p \,\|\, q) \;=\; \sum_x p(x)\log_2 \frac{p(x)}{q(x)}" display />
          <p>
            Gibbs&apos; inequality says D(p ‖ q) ≥ 0, with equality only when
            p = q: the right tree is never beaten on average. If q gives zero
            probability to an outcome p can produce, D is infinite: you built
            no branch for it.
          </p>
          <p>
            D is not a distance. It is not symmetric, D(p ‖ q) ≠ D(q ‖ p) in
            general, and it does not obey the triangle inequality. Mutual
            information is one example of it: I(X:Y) = D(p(x, y) ‖ p(x)p(y)),
            the cost of wrongly treating X and Y as independent. The quantum
            version, the relative entropy of two density matrices, appears in{' '}
            <LessonLink id="quantum_entropy" />.
          </p>
          <p>
            Fig. 6 opens on p = (0.5, 0.5) and q = (0.9, 0.1). Read the two
            readouts: 0.737 bits one way and 0.531 the other, so the order
            matters. Set a = b with the sliders and predict both before you look.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="relative"
          label="Relative entropy is not symmetric"
          caption="Two distributions over two outcomes: p (the bars labelled p) and q (the bars labelled q). The readout gives D(p ‖ q) and D(q ‖ p). With p = (0.5, 0.5) and q = (0.9, 0.1), D(p ‖ q) = 0.737 bits and D(q ‖ p) = 0.531 bits. Set a = b and both are 0. Set b to 1 and D(p ‖ q) becomes infinite."
        >
          <ShRelative />
        </Figure>

        <Takeaway>
          D(p ‖ q) = Σ p log₂ (p/q) ≥ 0 is the extra bits a model q costs on
          a source p. It is 0 only for p = q and is not symmetric.
        </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="A uniform tree on a skewed source"
          question="The Halves source (½, ¼, ⅛, ⅛) is coded with the tree for four equal outcomes, which asks 2 questions every time. What does that cost?"
          steps={[
            { do: 'Average questions = 2.', why: 'Every outcome takes 2.' },
            { do: 'H(p) = 1.75 bits.', why: 'From part 02.' },
            { do: 'D(p ‖ q) = ½ log₂ 2 + ¼ log₂ 1 + 2 × ⅛ log₂ ½ = 0.5 − 0.25 = 0.25 bits.', why: 'The definition, with q = ¼ each.' },
            { do: 'Check: 2 = 1.75 + 0.25.', why: 'Wrong-tree cost = H(p) + D(p ‖ q).' },
          ]}
          answer={<p>The uniform tree wastes 0.25 questions per outcome, exactly D(p ‖ q).</p>}
        />

        <SelfCheck
          question="p = (1, 0) and q = (0.5, 0.5). Find D(p ‖ q) and D(q ‖ p)."
          answer="D(p ‖ q) = 1 × log₂ (1/0.5) = 1 bit. D(q ‖ p) is infinite, because q gives probability 0.5 to an outcome p says never happens."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-practice') && (
      <Part
        id="part-practice"
        index={7}
        eyebrow="Entropy in practice"
        title="Text, qubits, and why processing cannot help"
        lede="Where do surprise, entropy and mutual information actually show up?"
      >
        <Split>
        <Prose>
          <p>
            <strong>Text.</strong> The letters of English are not equally
            common, so the entropy of their frequencies is below log₂ 26 =
            4.70 bits. The sample in Fig. 7 has 4.01 bits per letter. Letters
            also depend on the ones before them (q is almost always followed by
            u), and conditioning lowers entropy further. Shannon&apos;s 1951
            experiments, in which people guessed the next letter of a text,
            put printed English at about 0.6 to 1.3 bits per letter.
          </p>
          <p>
            <strong>A qubit&apos;s outcomes.</strong> Measuring a qubit gives 0
            or 1 with probabilities from the Born rule, so the outcome has a
            binary entropy. The state |+⟩ measured in the Z basis gives a fair
            coin: 1 bit. The state |0⟩ gives 0 bits. This is the entropy of
            one measurement&apos;s outcomes, not of the state itself; the
            entropy of a state is the subject of{' '}
            <LessonLink id="quantum_entropy" />.
          </p>
          <p>
            Fig. 7 opens on English, at 4.01 bits per letter. Switch to Vowels
            and predict the entropy first: five equally common letters give
            log<sub>2</sub> 5 = 2.32 bits.
          </p>
        </Prose>

        <Figure
          id="text"
          label="Letter frequencies and their entropy"
          caption="The bars are the letter frequencies of a short sample, most common first. English: 207 letters, 21 of them distinct, entropy 4.01 bits per letter, below log₂ 21 = 4.39 because the letters are not equally common. abab: 2 letters equally common, exactly 1 bit. Vowels: 5 letters equally common, log₂ 5 = 2.32 bits."
        >
          <ShText />
        </Figure>
        </Split>

        <Split>
        <Prose>
          <p>
            <strong>Data processing.</strong> Suppose X is sent, Y is received,
            and Z is computed from Y alone, with no further access to X. Then
          </p>
          <MathText value="I(X{:}Z) \;\le\; I(X{:}Y)" display />
          <p>
            No processing of Y, however clever, can create information about X
            that Y did not have. Each noisy stage can only lose it. Fig. 8
            chains two noisy copies. The quantum form of this inequality is the
            step that proves the Holevo bound in{' '}
            <LessonLink id="quantum_entropy" />.
          </p>
          <p>
            Drag either slider in Fig. 8 and predict before you look: the right
            bar, I(X:Z), is never taller than the left, I(X:Y). At ε₁ = ε₂ = 0.1
            they read 0.531 and 0.320 bits; set ε₂ = 0 and the two match.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="processing"
          label="Data processing never adds information"
          caption="A fair bit X is flipped with probability ε₁ to give Y, and Y is flipped with probability ε₂ to give Z. Left bar: I(X:Y). Right bar: I(X:Z). At ε₁ = ε₂ = 0.1 they are 0.531 and 0.320 bits. Drag either slider: the right bar is never taller than the left. With ε₂ = 0 they are equal."
        >
          <ShProcessing />
        </Figure>

        <Takeaway>
          English letters carry about 4 bits each on their own and far less in
          context. A measured qubit&apos;s outcome has a binary entropy. And
          I(X:Z) ≤ I(X:Y) whenever Z is made from Y alone.
        </Takeaway>

        <RealWorld title="Compression and error rates">
          A file compressor builds its question tree from the context of
          each symbol, which lowers the entropy it has to pay for. In quantum key
          distribution, the cost of an error rate ε on the shared key is
          h(ε) bits per bit, the noisy-copy loss of part 05; the{' '}
          <LessonLink id="quantum_networking" /> lesson spends it.
        </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="A tilted qubit, and two noisy stages"
          question="(a) A qubit cos(θ/2)|0⟩ + sin(θ/2)|1⟩ with θ = 60° is measured in Z. What is the entropy of the outcome? (b) A fair bit passes two stages that each flip it with probability 0.1. How much does the final bit know about the first?"
          steps={[
            { do: 'p(0) = cos² 30° = 0.75.', why: 'The Born rule.' },
            { do: 'H = h(0.75) = 0.811 bits.', why: 'Binary entropy.' },
            { do: 'Two flips of 0.1 make one flip of 0.1 × 0.9 + 0.9 × 0.1 = 0.18.', why: 'The bit ends flipped if exactly one stage flips it.' },
            { do: 'I(X:Z) = 1 − h(0.18) = 0.320 bits, against I(X:Y) = 0.531.', why: 'The noisy-copy formula.' },
          ]}
          answer={<p>(a) 0.811 bits. (b) 0.320 bits, less than the 0.531 bits after one stage, as data processing requires.</p>}
        />

        <SelfCheck
          question="What is the entropy of the outcome when |+⟩ is measured in the X basis?"
          answer="0 bits. |+⟩ is an eigenstate of X, so the outcome is + every time. The same state measured in Z gives 1 bit: the outcome entropy depends on the measurement as well as the state."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={8}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
        lede="Seven claims, each next to the rule or the figure that supports it."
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
            Information is measured in bits from probabilities alone. H is the
            average surprise and the least average number of questions; I is
            what two variables share; D is the cost of a wrong model; and
            processing can only lose information.
          </Takeaway>

          <SelfCheck
            question="A source has 8 equally likely outcomes. What is its entropy, and how many questions does the best tree ask?"
            answer="H = log₂ 8 = 3 bits, and the best tree asks exactly 3 questions every time, because ⅛ is a power of ½."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below lets you build a source and its question tree, take a joint table apart into its entropies, and measure the entropy of a text. Next in the course is <LessonLink id="channel_coding" />, which turns H into the limit of compression and I into the capacity of a noisy channel.</>}
        settled={[
          'Compute surprise and entropy in bits.',
          'Build the best question tree and compare it with H.',
          'Use the chain rule for joint and conditional entropy.',
          'Compute mutual information and relative entropy.',
          'Apply the data processing inequality.',
        ]}
        deferred={[
          {
            k: 'Compression and capacity',
            v: <>Why H is the limit of compression and 1 − h(ε) the capacity of a noisy bit channel: <LessonLink id="channel_coding" />.</>,
          },
          {
            k: 'The quantum version',
            v: <>The entropy of a density matrix, entanglement entropy and the Holevo bound: <LessonLink id="quantum_entropy" />.</>,
          },
          {
            k: 'Further reading',
            v: 'T. M. Cover and J. A. Thomas, Elements of Information Theory, 2nd ed., Sections 2.1 to 2.6 and 2.8 (entropy, mutual information, relative entropy, data processing) and Section 5.6 (Huffman codes). M. A. Nielsen and I. L. Chuang, Quantum Computation and Quantum Information, Sections 11.1 and 11.2. C. E. Shannon, A Mathematical Theory of Communication (1948) and Prediction and Entropy of Printed English (1951). D. A. Huffman, A Method for the Construction of Minimum-Redundancy Codes (1952).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

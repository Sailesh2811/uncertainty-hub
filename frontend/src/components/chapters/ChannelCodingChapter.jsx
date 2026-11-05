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
import CcCodeTree from './figures/CcCodeTree.jsx'
import CcTypical from './figures/CcTypical.jsx'
import CcHuffman from './figures/CcHuffman.jsx'
import CcChannels from './figures/CcChannels.jsx'
import CcCapacity from './figures/CcCapacity.jsx'
import CcRateError from './figures/CcRateError.jsx'
import CcHamming from './figures/CcHamming.jsx'
import './chapters.css'

/**
 * Channel Coding, QTM 04 Classical and Quantum Information Theory (AICTE
 * syllabus line: "Noiseless channel encoding; noisy channel encoding").
 *
 * Follows Cover and Thomas, Elements of Information Theory, 2nd ed.,
 * Sections 3.1 to 3.3 (the AEP and the typical set), 5.1 to 5.8 (prefix
 * codes, Kraft, Huffman) and 7.1 to 7.7 and 7.11 (capacity, the channel
 * coding theorem, Hamming codes); MacKay, Information Theory, Inference and
 * Learning Algorithms, Section 1.2 (the (7,4) Hamming code); and Nielsen
 * and Chuang, Sections 12.2.1 and 12.3.1, which restate both theorems before
 * their quantum versions.
 *
 * Eight parts on three pages:
 *
 *  - 01 source codes, prefix codes and the Kraft inequality.
 *  - 02 typical sequences and the source coding theorem.
 *  - 03 Huffman's code: H ≤ L < H + 1.
 *  - 04 channels: the BSC and the BEC, and I(X;Y) through them.
 *  - 05 capacity, and Shannon's noisy channel coding theorem.
 *  - 06 repetition codes: errors fall only as the rate falls.
 *  - 07 the Hamming [7,4] code and syndrome decoding.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/info/coding.js; the chapter test pins the
 * worked examples against it.
 */

const FIGURES = ['tree', 'typical', 'huffman', 'channels', 'capacity', 'rate', 'hamming']

const RECORD = [
  { k: 'Assumes', v: <>The <LessonLink id="shannon_entropy" /> lesson: H(X) and h(p) in bits, conditional entropy and mutual information. The binomial probabilities of <LessonLink id="probability_for_quantum" />.</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A prefix code, where no codeword starts another, can be read without separators. Codeword lengths l can be a prefix code exactly when Σ 2⁻ˡ ≤ 1.', rests: 'The Kraft inequality. Lengths 1, 2, 3, 3 give a sum of 1; lengths 1, 1, 2 give 1.25 and cannot (Fig. 1).' },
  { claim: 'Long strings from a source are almost always typical: about 2 to the power nH of them, each with probability about 2 to the power −nH. So n symbols compress to about nH bits, and no further.', rests: 'For 1,000 flips with p = 0.1, the typical set holds 0.898 of the probability in 2 to the power 510 strings, out of 2 to the power 1,000 (Fig. 2).' },
  { claim: 'Huffman\'s code is the shortest prefix code for a known distribution, and its average length obeys H ≤ L < H + 1.', rests: 'For 0.4, 0.3, 0.2, 0.1: L = 1.9 bits against H = 1.846 (Fig. 3).' },
  { claim: 'A channel is a table of output probabilities for each input. I(X;Y) = H(Y) − H(Y|X) is the information one use carries.', rests: 'A BSC with p = 0.1 and a uniform input carries 1 − 0.469 = 0.531 bits per use (Fig. 4).' },
  { claim: 'Capacity is the largest I(X;Y) over input distributions: 1 − h(p) for the BSC, 1 − ε for the BEC. Below capacity, codes exist with error as small as you like; above it, none do.', rests: 'Shannon\'s noisy channel coding theorem. At p = 0.1 the input q = 0.2 gives only 0.358 bits (Fig. 5).' },
  { claim: 'Repetition codes lower the error only by lowering the rate towards 0.', rests: 'At p = 0.1, lengths 3, 5 and 7 give 0.028, 0.0086 and 0.0027 at rates 1/3, 1/5 and 1/7 (Fig. 6).' },
  { claim: 'The Hamming [7,4] code sends 4 data bits in 7 and corrects any single flip. Its three parity checks, the syndrome, spell the flipped position in binary.', rests: 'Data 1011 is sent as 0110011. A flip at position 5 gives syndrome 101 = 5 (Fig. 7).' },
]

export default function ChannelCodingChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('channel_coding', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="channel_coding"
        title="Channel Coding"
        lede="Entropy says how much information a source produces. This lesson answers the two practical questions behind it. How few bits can store a message? And how fast can a message cross a noisy line and still arrive intact? Shannon answered both in 1948, with two theorems and two numbers: the entropy and the capacity."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Test a code for the prefix property and check the Kraft inequality.</li>
            <li>Explain typical sequences and why a source compresses to its entropy.</li>
            <li>Build a Huffman code and compare its average length with H.</li>
            <li>Describe the binary symmetric and erasure channels.</li>
            <li>Compute a channel&apos;s capacity and state the noisy channel coding theorem.</li>
            <li>Compute the error of a repetition code under majority vote.</li>
            <li>Encode with the Hamming [7,4] code and correct one flip from its syndrome.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-source-codes') && (
      <Part
        id="part-source-codes"
        index={1}
        eyebrow="Source codes"
        title="Writing symbols as bits"
        lede="How do you turn a stream of symbols into bits that stay short on average and can still be read back without any separators?"
      >
        <Split>
        <Prose>
          <p>
            A source is anything that emits symbols one after another: letters
            of text, pixels, readings from a sensor. A source code assigns
            each symbol a codeword, a string of bits. Its length l is the
            number of bits.
          </p>
          <p>
            The simplest code gives every symbol the same length. Four symbols
            A, B, C and D need 2 bits each: 00, 01, 10, 11. If some symbols
            are more common, a shorter codeword for them saves bits on
            average. The average length is
          </p>
          <MathText value="L = \sum_x p(x)\, l(x)" display />
          <p>
            Codewords are sent one after another with no gaps, so the receiver
            must find where each one ends. A prefix code makes this easy. In
            a prefix code no codeword is the start (the prefix) of another.
            The receiver reads bits until they match a codeword, and that
            match is the only possible one.
          </p>
          <p>
            Short codewords use up room. Draw the codewords as nodes of a
            binary tree, 0 to the left and 1 to the right. A codeword of
            length l blocks every node below it, a fraction 2<sup>−l</sup> of
            the tree. This gives the Kraft inequality: lengths l<sub>1</sub>,{' '}
            l<sub>2</sub>, and so on can belong to a prefix code if and only
            if
          </p>
          <MathText value="\sum_i 2^{-l_i} \le 1" display />
          <p>
            Fig. 1 opens on the Prefix code 0, 10, 110, 111, whose Kraft sum
            reads 1.000. Before you switch the Code chip to Not prefix, decide
            what that sum should do. It jumps to 1.500 and Prefix free turns to
            no, because two of the codewords are now just 0 and 1.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="tree"
          label="Three codes on one tree"
          caption="Each filled node is a codeword, and its path from the top spells it: left is 0, right is 1. The Prefix code 0, 10, 110, 111 puts no codeword above another, and its Kraft sum is 1. The Not prefix code 0, 1, 01, 10 has its Kraft sum at 1.5, above 1: the bits 01 could be A then B, or C. The average length uses the source ½, ¼, ⅛, ⅛."
        >
          <CcCodeTree />
        </Figure>

          <Takeaway>
            A prefix code can be read without separators. Lengths l work for
            a prefix code exactly when Σ 2⁻ˡ ≤ 1.
          </Takeaway>

          <Trap
            claim="Give every symbol a short codeword and the code gets shorter."
            truth="The Kraft sum caps how many short codewords fit. Shortening one codeword forces others to be longer. The saving comes from giving the short ones to the common symbols."
          />
        </Rail>
        </Split>

        <Worked
          title="A prefix code for an uneven source"
          question="A source emits A, B, C, D with probabilities ½, ¼, ⅛, ⅛. Check the code 0, 10, 110, 111, and compare its average length with the 2 bits of the fixed-length code."
          steps={[
            { do: 'No codeword starts another: 0 is not the start of 10, 110 or 111, and 10 is not the start of 110 or 111.', why: 'The prefix property.' },
            { do: 'Kraft sum = ½ + ¼ + ⅛ + ⅛ = 1.', why: 'Lengths 1, 2, 3, 3.' },
            { do: 'L = ½ × 1 + ¼ × 2 + ⅛ × 3 + ⅛ × 3 = 1.75 bits.', why: 'L = Σ p(x) l(x).' },
            { do: 'H = ½ × 1 + ¼ × 2 + ⅛ × 3 + ⅛ × 3 = 1.75 bits.', why: 'Here each −log₂ p(x) equals l(x).' },
          ]}
          answer={<p>The code is prefix free and averages 1.75 bits per symbol, 12.5% less than 2 bits. It also equals the entropy, which part 02 shows is the best any code can do.</p>}
        />

        <SelfCheck
          question="Can three symbols have prefix codewords of lengths 1, 1 and 2?"
          answer="No. The Kraft sum is ½ + ½ + ¼ = 1.25, above 1. Two codewords of length 1 are 0 and 1, and every longer string starts with one of them."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-typical') && (
      <Part
        id="part-typical"
        index={2}
        eyebrow="Typical sequences"
        title="Why a source compresses to its entropy"
        lede="Why can a long message be squeezed to a size set by its entropy, and no smaller? Because a source almost always emits one string from a small set, with about 2 to the power nH members."
      >
        <Split>
        <Prose>
          <p>
            Flip a biased coin n times, with P(1) = p. A string with k ones
            has probability p<sup>k</sup>(1 − p)<sup>n − k</sup>. The number of
            ones is close to np in almost every run: this is the law of large
            numbers from <LessonLink id="probability_for_quantum" />.
          </p>
          <p>
            A string with exactly np ones has probability 2<sup>−nh(p)</sup>,{' '}
            where h(p) is the binary entropy. Call a string typical when its
            probability is within a factor 2<sup>±nε</sup> of that value, for
            a small ε. The asymptotic equipartition property (AEP) says that
            as n grows:
          </p>
          <ul>
            <li>the typical strings carry almost all the probability;</li>
            <li>each has probability close to 2<sup>−nH</sup>;</li>
            <li>so there are close to 2<sup>nH</sup> of them.</li>
          </ul>
          <p>
            This holds for any source of independent symbols with entropy H.
            Here is the consequence. To store n symbols, number the typical
            strings and send the number. That takes about nH bits. The rare
            atypical strings can be sent in full with a flag bit, which costs
            almost nothing on average. Shannon&apos;s source coding theorem
            states both halves:
          </p>
          <MathText value="\text{n symbols can be stored in about } nH \text{ bits, and not in fewer}" display />
          <p>
            Fewer than nH bits per n symbols means some typical strings share
            a codeword, and the error then stays large however long the
            message.
          </p>
          <p>
            Fig. 2 opens at n = 100, where the typical set holds P(typical) =
            0.382. Before you raise the flip count to 1,000, predict whether
            that fraction climbs or falls. It climbs to 0.898, and the count of
            typical strings reads log₂ = 510.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="typical"
          label="The typical set of a biased coin"
          caption="The bars give the probability of k ones in n flips with P(1) = 0.1, against k/n. The highlighted bars are the typical strings, within ε = 0.05 of h(0.1) per flip. At n = 100 they hold 0.382 of the probability; at n = 1,000 they hold 0.898. At n = 1,000 there are about 2 to the power 510 of them, out of 2 to the power 1,000 strings in all."
        >
          <CcTypical />
        </Figure>

          <Takeaway>
            n symbols from a source of entropy H are almost always one of
            about 2 to the power nH typical strings. So they compress to about
            nH bits, and no further.
          </Takeaway>

          <Trap
            claim="The most likely string is a typical one."
            truth="For 100 flips with p = 0.1, all zeros is the single most likely string, with probability 2.66 × 10⁻⁵. But it is one string. The roughly 2 to the power 47 typical strings, each about 7.6 × 10⁻¹⁵, together far outweigh it."
          />
        </Rail>
        </Split>

        <Worked
          title="Compressing 1,000 coin flips"
          question="A coin gives 1 with probability 0.1. How many bits does it take to store 1,000 flips, and what does the typical set at ε = 0.05 look like?"
          steps={[
            { do: 'h(0.1) = −0.1 log₂ 0.1 − 0.9 log₂ 0.9 = 0.469 bits.', why: 'The entropy per flip.' },
            { do: 'nH = 1,000 × 0.469 = 469 bits.', why: 'The source coding theorem.' },
            { do: 'Typical strings have 85 to 115 ones. There are about 2 to the power 510 of them, under the bound n(H + ε) = 519.', why: 'Counted exactly in Fig. 2.' },
            { do: 'They hold 0.898 of the probability.', why: 'The AEP: this tends to 1 as n grows.' },
          ]}
          answer={<p>About 469 bits are enough, against 1,000 stored raw. A practical code reaches close to this with blocks of flips, as part 03 shows.</p>}
        />

        <SelfCheck
          question="By how much can 1,000 flips of a fair coin be compressed?"
          answer="Not at all. h(0.5) = 1 bit per flip, so nH = 1,000 bits. Every string is typical, and every one is equally likely."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-huffman') && (
      <Part
        id="part-huffman"
        index={3}
        eyebrow="Huffman coding"
        title="The shortest prefix code for a known source"
        lede="What is the shortest prefix code for a source whose symbol frequencies you already know? Merge the two least likely symbols, repeat, and read the codewords off the merges."
      >
        <Split>
        <Prose>
          <p>
            Huffman&apos;s algorithm (1952) builds the prefix code with the
            smallest average length for a given distribution:
          </p>
          <ol>
            <li>List the symbols with their probabilities.</li>
            <li>Take the two smallest. Merge them into one node whose probability is their sum.</li>
            <li>Repeat until one node is left.</li>
            <li>Label the two branches of every merge 0 and 1. A symbol&apos;s codeword is the labels on the path from the last merge down to it.</li>
          </ol>
          <p>
            The two least likely symbols end up deepest, with the longest
            codewords. Huffman&apos;s code is optimal: no prefix code has a
            smaller L. Its length is bounded by the entropy on both sides:
          </p>
          <MathText value="H \le L < H + 1" display />
          <p>
            L equals H exactly when every probability is a power of ½. Then
            each symbol can have a codeword of length −log₂ p(x), as in part
            01. Otherwise L sits above H. The gap is at most 1 bit per symbol.
            Coding blocks of k symbols at a time shrinks it to at most 1/k
            bits per symbol.
          </p>
          <p>
            Fig. 3 opens on the Skewed source, where L sits just 0.054 bit above
            H. Switch the Source chip to Peaked and watch the gap L − H open to
            0.402, the widest of the four, because its 0.85 symbol still has to
            spend a whole bit.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="huffman"
          label="Huffman's code for four sources"
          caption="Left: the merges, in order, each adding the two smallest probabilities. Right: each symbol's probability and its codeword. For Skewed, 0.4, 0.3, 0.2, 0.1, the code is 1, 01, 000, 001 and L = 1.900 bits against H = 1.846. Dyadic and Uniform reach L = H exactly. Peaked, 0.85 and three of 0.05, leaves the largest gap, 0.402 bits."
        >
          <CcHuffman />
        </Figure>

          <Takeaway>
            Huffman merges the two least likely nodes until one is left. It is
            the best prefix code, and H ≤ L &lt; H + 1.
          </Takeaway>

          <Trap
            claim="Huffman's code always reaches the entropy."
            truth="Only when every probability is a power of ½. For 0.85, 0.05, 0.05, 0.05 it averages 1.25 bits against H = 0.848, because no codeword can be shorter than 1 bit."
          />
        </Rail>
        </Split>

        <Worked
          title="Huffman's code for 0.4, 0.3, 0.2, 0.1"
          question="Build Huffman's code for A, B, C, D with probabilities 0.4, 0.3, 0.2, 0.1, and compare its average length with H."
          steps={[
            { do: 'Merge D and C: 0.1 + 0.2 = 0.3.', why: 'The two smallest.' },
            { do: 'Merge B with the new node: 0.3 + 0.3 = 0.6.', why: 'Now the two smallest are both 0.3.' },
            { do: 'Merge A with it: 0.4 + 0.6 = 1. Labelling gives A = 1, B = 01, C = 000, D = 001.', why: 'Lengths 1, 2, 3, 3.' },
            { do: 'L = 0.4 × 1 + 0.3 × 2 + 0.2 × 3 + 0.1 × 3 = 1.9 bits.', why: 'L = Σ p l.' },
            { do: 'H = 1.846 bits.', why: '−Σ p log₂ p.' },
          ]}
          answer={<p>L = 1.9 bits, 0.054 above H = 1.846 and well inside H + 1. Which branch is labelled 0 is a free choice; a different choice gives other codewords of the same lengths.</p>}
        />

        <SelfCheck
          question="What does Huffman's code do for four equally likely symbols?"
          answer="It merges them in pairs and gives each a 2-bit codeword. L = 2 bits = H. A fixed-length code is already optimal for a uniform source."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-channels') && (
      <Part
        id="part-channels"
        index={4}
        eyebrow="Noisy channels"
        title="What goes in is not always what comes out"
        lede="How do you describe a line that sometimes corrupts what you send? By the probability of each output for each input. Two simple channels cover most of the ideas."
      >
        <Split>
        <Prose>
          <p>
            A channel is anything that carries symbols from a sender to a
            receiver: a cable, a radio link, a hard disk read back later. The
            sender puts in X. The receiver gets Y. A noisy channel is fixed by
            the conditional probabilities p(y | x) of each output given each
            input. Each use is independent of the others.
          </p>
          <p>
            The binary symmetric channel (BSC) takes a bit and flips it with
            probability p. The receiver cannot tell which bits were flipped.
          </p>
          <p>
            The binary erasure channel (BEC) loses each bit with probability
            ε. A lost bit arrives as the mark ?, so the receiver knows which
            bits are missing.
          </p>
          <p>
            How much does one use carry? The <LessonLink id="shannon_entropy" />{' '}
            lesson defined the mutual information, the drop in uncertainty
            about one variable from learning the other:
          </p>
          <MathText value="I(X;Y) = H(Y) - H(Y \mid X)" display />
          <p>
            For a BSC, H(Y | X) = h(p) whatever the input, because given X the
            only uncertainty is whether the bit flipped. With a uniform input,
            Y is uniform too, so H(Y) = 1 and I(X;Y) = 1 − h(p).
          </p>
          <p>
            Fig. 4 opens at p = ε = 0.10. Before you drag the slider to 0.5,
            predict which channel goes dead. The BSC capacity falls to 0.000,
            because its output stops depending on the input, while the BEC still
            reads 0.500: an erasure says which bits were lost, a flip does not.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="channels"
          label="The binary symmetric and erasure channels"
          caption="Each line is a possible path from input to output, drawn thicker when more likely. Left, the BSC: a bit crosses with probability 1 − p and flips with probability p (the crossing lines). Right, the BEC: a bit crosses with probability 1 − ε or becomes ? with probability ε. Move the slider to 0.5: the BSC output no longer depends on the input and its capacity is 0, while the BEC still delivers half the bits."
        >
          <CcChannels />
        </Figure>

          <Takeaway>
            A channel is p(y | x). The BSC flips with probability p; the BEC
            erases with probability ε. One use carries I(X;Y) = H(Y) −
            H(Y | X) bits.
          </Takeaway>

          <Trap
            claim="A 10% error rate leaves 90% of the information."
            truth="That is true for erasures, which announce themselves. For flips, which do not, a BSC with p = 0.1 carries only 0.531 bits per use."
          />
        </Rail>
        </Split>

        <Worked
          title="Information through each channel"
          question="Send uniformly random bits through a BSC with p = 0.1 and through a BEC with ε = 0.1. How much information does one use carry in each?"
          steps={[
            { do: 'BSC: H(Y) = 1, because the output is still uniform.', why: 'Flips swap 0 and 1 equally.' },
            { do: 'BSC: H(Y | X) = h(0.1) = 0.469.', why: 'The only doubt is whether the bit flipped.' },
            { do: 'BSC: I = 1 − 0.469 = 0.531 bits.', why: 'I = H(Y) − H(Y | X).' },
            { do: 'BEC: 90% of bits arrive and are certain; 10% arrive as ? and say nothing. I = 0.9 bits.', why: 'For the BEC, I = (1 − ε) h(q) with q = ½.' },
          ]}
          answer={<p>0.531 bits per use for the BSC, 0.9 for the BEC. The same error rate costs much more when the receiver cannot see which bits are wrong.</p>}
        />

        <SelfCheck
          question="A BSC flips every bit, p = 1. How much information does it carry?"
          answer="1 bit per use. The receiver knows every bit is flipped and flips it back. h(1) = 0, so 1 − h(p) = 1. The useless BSC is p = ½."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-capacity') && (
      <Part
        id="part-capacity"
        index={5}
        eyebrow="Capacity"
        title="The fastest reliable rate"
        lede="How fast can a message cross a noisy line and still arrive intact? The capacity is the most information one use can carry, and Shannon proved it is also that fastest reliable rate."
      >
        <Split>
        <Prose>
          <p>
            I(X;Y) depends on the input distribution as well as on the
            channel. The sender is free to choose the input, so the channel
            itself is described by the best choice. That maximum is the
            capacity:
          </p>
          <MathText value="C = \max_{p(x)} I(X;Y)" display />
          <p>
            For the BSC and the BEC the uniform input is best, by symmetry:
          </p>
          <MathText value="C_{\text{BSC}} = 1 - h(p), \qquad C_{\text{BEC}} = 1 - \varepsilon" display />
          <p>
            A code sends k message bits using n channel bits. Its rate is
            R = k/n bits per use. Shannon&apos;s noisy channel coding theorem
            (1948) has two halves:
          </p>
          <ul>
            <li>For every rate R below C, there are codes whose error probability goes to 0 as n grows.</li>
            <li>For every rate above C, the error probability stays bounded away from 0, whatever the code.</li>
          </ul>
          <p>
            The first half is surprising. Noise does not force errors. It only
            limits the rate. The proof picks codewords at random and decodes
            to the codeword jointly typical with what arrived, the idea of
            part 02 applied to pairs. It shows good codes exist but not how to
            build one that is fast to decode. Parts 06 and 07 look at codes
            people can use.
          </p>
          <p>
            Fig. 5 opens at flip p = 0.10 and input bias q = 0.20, where
            I(X;Y) reads 0.358, below the dashed capacity line. Drag q toward
            0.50 and watch the dot climb to the peak, 0.531: the capacity is
            reached only when the input is balanced.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="capacity"
          label="Mutual information against the input"
          caption="The curve is I(X;Y) for a BSC with flip probability p, as the input bias q = P(X = 1) varies. The dot is the chosen q. The curve peaks at q = ½, and the peak is the capacity 1 − h(p), the dashed line. At p = 0.1, q = 0.2 gives 0.358 bits against the capacity 0.531."
        >
          <CcCapacity />
        </Figure>

          <Takeaway>
            C = max I(X;Y). For the BSC, 1 − h(p); for the BEC, 1 − ε. Below C
            the error can be made as small as you like; above C it cannot.
          </Takeaway>

          <RealWorld title="Where capacity is felt">
            Mobile networks, Wi-Fi and deep-space probes all choose their
            code rate from an estimate of the channel. When the signal
            weakens, the link drops to a lower rate, because the capacity has
            fallen below the rate it was using.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Using a capacity"
          question="A link behaves as a BSC with p = 0.1. What is its capacity, and how many channel bits does a 1,000-bit message need at the least?"
          steps={[
            { do: 'C = 1 − h(0.1) = 1 − 0.469 = 0.531 bits per use.', why: 'The BSC capacity.' },
            { do: 'n ≥ 1,000 / 0.531 = 1,883.2, so at least 1,884 uses.', why: 'A reliable code needs R = 1,000/n below C.' },
            { do: 'Check the input q = 0.2: P(Y = 1) = 0.2 × 0.9 + 0.8 × 0.1 = 0.26, H(Y) = h(0.26) = 0.827, I = 0.827 − 0.469 = 0.358.', why: 'A biased input wastes capacity.' },
          ]}
          answer={<p>The capacity is 0.531 bits per use, so 1,000 message bits need at least 1,884 channel bits. Any code that tries to use fewer will make errors that do not go away.</p>}
        />

        <SelfCheck
          question="What is the capacity of a BSC with p = 0.5, and why?"
          answer="0. Each output is 0 or 1 with probability ½ whatever went in, so Y says nothing about X. h(0.5) = 1, and 1 − 1 = 0."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-repetition') && (
      <Part
        id="part-repetition"
        index={6}
        eyebrow="Repetition codes"
        title="The obvious code, and why it is not enough"
        lede="Does driving the error down always mean sending more copies? Repeat each bit and take a vote: the error falls, but so does the rate."
      >
        <Split>
        <Prose>
          <p>
            The simplest error-correcting code repeats each bit n times, for
            an odd n. The receiver takes a majority vote. The vote is wrong
            when more than half of the n copies flipped:
          </p>
          <MathText value="P_{\text{error}} = \sum_{k > n/2} \binom{n}{k} p^{k} (1 - p)^{n - k}" display />
          <p>
            Each term is the binomial probability of exactly k flips. For
            n = 3 the vote fails on two or three flips: 3p<sup>2</sup>(1 − p) +
            p<sup>3</sup>. For small p this is about 3p<sup>2</sup>, much smaller
            than p.
          </p>
          <p>
            The price is the rate. A repetition code of length n has rate
            1/n. To push the error towards 0 you must let n grow, so the rate
            falls towards 0 as well. Fig. 6 puts the repetition codes on one
            plane, rate against error, beside the capacity. They all hug the
            left edge.
          </p>
          <p>
            Shannon&apos;s theorem says this trade is not forced. At p = 0.1 a
            good code can run at any rate up to 0.531 with an error as small
            as you like. A repetition code needs length 23, a rate of 1/23,
            before its error falls below 10<sup>−6</sup>.
          </p>
          <p>
            Fig. 6 opens at p = 0.10, with the repetition dots R3, R5 and R7 at
            errors 0.0280, 0.0086 and 0.0027, each far to the left of the dashed
            capacity line. Drag p down and watch every dot slide further left as
            the channel quietens, yet none of them reaches the line.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="rate"
          label="Rate against error for codes on one channel"
          caption="Each dot is a code on a BSC with flip probability p. Accent dots: repetition codes of length 1, 3, 5, 7 and 9, at rates 1, 1/3, 1/5, 1/7 and 1/9. The highlighted dot is the Hamming [7,4] code of part 07, rate 4/7. The error axis is logarithmic. The dashed line is the capacity: the theorem allows any error, however small, anywhere to its left."
        >
          <CcRateError />
        </Figure>

          <Takeaway>
            Repetition of length n has rate 1/n and fails when more than half
            the copies flip. Its error goes to 0 only as its rate goes to 0.
          </Takeaway>

          <Trap
            claim="Reliable communication over a noisy channel needs ever more redundancy."
            truth="Shannon's theorem says no. Below capacity, the error can be made as small as you like at a fixed rate, by coding long blocks cleverly rather than repeating each bit."
          />
        </Rail>
        </Split>

        <Worked
          title="Majority vote at p = 0.1"
          question="Find the error of the repetition codes of length 3 and 5 on a BSC with p = 0.1."
          steps={[
            { do: 'n = 3: two flips, 3 × 0.1² × 0.9 = 0.027.', why: 'Three choices of which two flipped.' },
            { do: 'n = 3: three flips, 0.1³ = 0.001. Total 0.028.', why: 'The vote fails on two or more.' },
            { do: 'n = 5: three or more flips, 10 × 0.001 × 0.81 + 5 × 0.0001 × 0.9 + 0.00001 = 0.0086.', why: 'C(5,3) = 10, C(5,4) = 5.' },
            { do: 'Rates: 1/3 and 1/5.', why: 'One message bit per n channel bits.' },
          ]}
          answer={<p>The error falls from 0.1 to 0.028 to 0.0086, but the rate falls from 1 to 1/3 to 1/5. Length 7 gives 0.0027 at rate 1/7.</p>}
        />

        <SelfCheck
          question="What is the error of the length-3 repetition code at p = 0.01?"
          answer="3 × 0.0001 × 0.99 + 0.000001 = 0.000298, about 3p². More than thirty times better than sending the bit once, at a third of the rate."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-hamming') && (
      <Part
        id="part-hamming"
        index={7}
        eyebrow="The Hamming code"
        title="Seven bits that find their own error"
        lede="Can a code not just notice an error but point to the exact bit that flipped? Three parity checks, each over a different set of positions, locate any single flip in seven bits."
      >
        <Split>
        <Prose>
          <p>
            A parity bit is the sum of some bits modulo 2: it is 1 when they
            contain an odd number of 1s. Richard Hamming (1950) found a way to
            add three parity bits to four data bits so that any single flip
            can be found and undone.
          </p>
          <p>
            Number the seven positions 1 to 7. Put the parity bits at
            positions 1, 2 and 4 and the data bits d1, d2, d3, d4 at 3, 5, 6
            and 7. Parity bit 1 makes positions 1, 3, 5, 7 contain an even
            number of 1s. Parity bit 2 does the same for 2, 3, 6, 7, and
            parity bit 4 for 4, 5, 6, 7. Each position is in the checks named
            by its binary digits: 5 = 101 is in checks 4 and 1.
          </p>
          <p>
            The receiver repeats the three checks on what arrived. The result,
            written s4 s2 s1, is called the syndrome. With no flip every check
            passes and the syndrome is 000. With one flip at position j,
            exactly the checks containing j fail, so the syndrome is j in
            binary. The receiver flips that bit back.
          </p>
          <p>
            The code has rate 4/7 = 0.571. It corrects any one flip in a block
            of seven. Two flips produce a wrong syndrome, and the decoder then
            makes things worse.
          </p>
          <p>
            Fig. 7 opens on data 1011 with position 5 flipped, where the
            syndrome reads 101 = 5. Press any other received position and
            predict the syndrome before you read it: it always spells the
            flipped position in binary.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="hamming"
          label="One flip, found by its syndrome"
          caption="Top: four data bits; press one to change it. Middle: the received seven-bit word. Parity bits at 1, 2 and 4 are shaded; press a position to flip it in the channel, shown highlighted. Below: the three checks on the received word and the syndrome they spell. With data 1011 and a flip at 5, checks 4 and 1 fail, the syndrome is 101 = 5, and the data reads back as 1011."
        >
          <CcHamming />
        </Figure>

          <Takeaway>
            Hamming [7,4]: 4 data bits, 3 parity bits, rate 4/7. The syndrome
            s4 s2 s1 is the position of a single flip in binary.
          </Takeaway>

          <RealWorld title="The same idea, for qubits">
            Quantum error correction measures parity checks too, without
            reading the data, and uses the syndrome to choose a correction.
            The Steane code, a seven-qubit code, is built from two copies of
            the Hamming [7,4] checks. The{' '}
            <LessonLink id="quantum_error_correction" /> lesson starts from
            the repetition code of part 06.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Encode 1011, flip position 5, decode"
          question="Encode the data 1011 with the Hamming [7,4] code. Position 5 is flipped in the channel. Find the syndrome and recover the data."
          steps={[
            { do: 'Data at 3, 5, 6, 7: 1, 0, 1, 1.', why: 'd1 to d4.' },
            { do: 'Bit 1 = 1 ⊕ 0 ⊕ 1 = 0. Bit 2 = 1 ⊕ 1 ⊕ 1 = 1. Bit 4 = 0 ⊕ 1 ⊕ 1 = 0. Sent: 0110011.', why: 'Each parity bit makes its check even. ⊕ is addition modulo 2.' },
            { do: 'Received: 0110111.', why: 'Position 5 flipped from 0 to 1.' },
            { do: 'Check 1 (1, 3, 5, 7): 0 + 1 + 1 + 1 is odd, s1 = 1. Check 2 (2, 3, 6, 7): 1 + 1 + 1 + 1 is even, s2 = 0. Check 4 (4, 5, 6, 7): 0 + 1 + 1 + 1 is odd, s4 = 1.', why: 'Repeat each check on the received word.' },
            { do: 'Syndrome 101 = 5. Flip position 5 back and read 1011.', why: 'The syndrome names the flipped position.' },
          ]}
          answer={<p>The syndrome 101 points at position 5, and the data 1011 comes back intact. The receiver never saw the sent word.</p>}
        />

        <SelfCheck
          question="On a BSC with p = 0.01, how often does a Hamming block of seven bits fail, and how does that compare with sending the four data bits raw?"
          answer="It fails when two or more of the seven bits flip: 1 − 0.99⁷ − 7 × 0.01 × 0.99⁶ = 0.0020. Four raw bits have at least one error with probability 1 − 0.99⁴ = 0.039, about twenty times more often."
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
            Two numbers set the limits. A source needs H bits per symbol, and
            no fewer. A channel carries C bits per use, and no more. Below C,
            good codes make errors as rare as you like.
          </Takeaway>

          <SelfCheck
            question="At p = 0.1, can the Hamming [7,4] code be made reliable by using it on longer and longer messages?"
            answer="No. Its rate 4/7 = 0.571 is above the capacity 0.531, so no code at that rate can be reliable on this channel. The capacity equals 4/7 at p = 0.088."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below builds Huffman codes for any of four sources and sends seeded bits through a binary symmetric channel raw, with a repetition code and with the Hamming code. Next in the course is <LessonLink id="quantum_channels" />, where the channel of this lesson becomes a noisy process acting on quantum states.</>}
        settled={[
          'Test a code for the prefix property and the Kraft inequality.',
          'Explain why a source compresses to about nH bits.',
          'Build a Huffman code and compare L with H.',
          'Compute I(X;Y) and the capacity of the BSC and the BEC.',
          'State the noisy channel coding theorem.',
          'Compute the error of a repetition code.',
          'Encode and decode the Hamming [7,4] code.',
        ]}
        deferred={[
          {
            k: 'Codes that reach capacity',
            v: 'Low-density parity-check (LDPC) codes, used in Wi-Fi and 5G data channels, and polar codes, used in 5G control channels, run close to capacity with fast decoders. Both are built from many sparse parity checks.',
          },
          {
            k: 'The quantum versions',
            v: <>Schumacher compression replaces H by the von Neumann entropy of <LessonLink id="quantum_entropy" />, and <LessonLink id="quantum_channel_capacity" /> asks what a noisy quantum channel can carry.</>,
          },
          {
            k: 'Further reading',
            v: 'T. M. Cover and J. A. Thomas, Elements of Information Theory, 2nd ed., Sections 3.1 to 3.3 (the asymptotic equipartition property), 5.1 to 5.8 (prefix codes, Kraft, Huffman) and 7.1 to 7.7 and 7.11 (channel capacity, the channel coding theorem, Hamming codes). D. J. C. MacKay, Information Theory, Inference and Learning Algorithms, Section 1.2 (the (7,4) Hamming code). M. A. Nielsen and I. L. Chuang, Quantum Computation and Quantum Information, Sections 12.2.1 and 12.3.1 (the classical theorems before their quantum versions).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

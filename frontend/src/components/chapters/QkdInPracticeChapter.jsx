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
import KpCascade from './figures/KpCascade.jsx'
import KpLeakage from './figures/KpLeakage.jsx'
import KpToeplitz from './figures/KpToeplitz.jsx'
import KpFinite from './figures/KpFinite.jsx'
import KpPoisson from './figures/KpPoisson.jsx'
import KpDecoy from './figures/KpDecoy.jsx'
import KpRate from './figures/KpRate.jsx'
import './chapters.css'

/**
 * From Raw Bits to a Secret Key, the mechanics of a real QKD link.
 *
 * The BB84 lesson ended with a sifted key, an error rate Q from a sample, and
 * the rule 1 − 2h(Q). This chapter opens that rule up. Error correction is
 * Cascade, run for real; every parity it announces is counted, and the count
 * is the f·h(Q) term. Privacy amplification is a Toeplitz hash, sized by the
 * leftover hash lemma. A finite block pays for its statistics. Then the
 * photons: a laser pulse sometimes carries two, the photon-number-splitting
 * attack exploits that, and decoy states take the advantage back.
 *
 * Eight parts on four pages:
 *
 *  - 01 Cascade: block parities, BINARY, shuffled passes, the cascade.
 *  - 02 leakage: f = leaked/(n h(Q)), measured on Cascade.
 *  - 03 privacy amplification: Toeplitz hashing, the leftover hash lemma,
 *       1 − h(Q) − f h(Q).
 *  - 04 finite keys: a Hoeffding margin on the phase error, and no key from
 *       small blocks.
 *  - 05 weak pulses: Poisson photon numbers and the PNS attack (GLLP).
 *  - 06 decoy states: Lo, Ma and Chen's asymptotic rate.
 *  - 07 the rate against distance, decoy against no decoy.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/qkdPipeline.js; the chapter test pins
 * the worked examples against it.
 */

const FIGURES = ['cascade', 'leakage', 'toeplitz', 'finite', 'poisson', 'decoy', 'rate']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="quantum_key_distribution" /> and <LessonLink id="quantum_entropy" />: BB84, sifting, the error rate Q and the binary entropy h.</> },
  { k: 'Figures', v: '7, each computed from the protocol it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'Cascade finds errors by comparing block parities in public, then halving any block whose parities differ.', rests: 'An odd number of errors flips a block parity; BINARY finds one in ⌈log2 k⌉ more parities. Even numbers hide until a shuffled pass splits them (Fig. 1).' },
  { claim: 'Every announced parity is a bit of information about the key, so error correction leaks at least n h(Q) bits.', rests: 'Shannon\'s limit. Our Cascade leaks f ≈ 1.16 times it at Q = 3% (Fig. 2).' },
  { claim: 'A random Toeplitz hash turns a key Eve partly knows into a shorter one she knows almost nothing about.', rests: 'The family is universal, and the leftover hash lemma gives Hmin − 2 log2(1/ε) bits, Hmin being what Eve does not know (Fig. 3).' },
  { claim: 'Asymptotically the secret fraction is 1 − h(Q) − f h(Q), which is 1 − 2h(Q) at f = 1.', rests: 'h(Q) for the phase errors Eve could cause, f h(Q) for the parities.' },
  { claim: 'A finite block pays a statistical margin, and blocks below about 700 bits give no key at Q = 3%.', rests: 'The phase error is bounded at Q + √(ln(1/ε)/(2k)), a simplified Hoeffding bound (Fig. 4).' },
  { claim: 'A weak laser pulse sometimes holds two photons, and the photon-number-splitting attack reads those without causing errors.', rests: 'Poisson: at μ = 0.1, 4.9% of non-empty pulses carry two or more (Fig. 5).' },
  { claim: 'Decoy pulses of other intensities let Alice and Bob measure the single-photon yield, which restores μ ≈ 0.5 and a range of about 142 km against 40 km without.', rests: 'Lo, Ma and Chen 2005 with the GYS parameters (Figs. 6 and 7).' },
]

export default function QkdInPracticeChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('qkd_in_practice', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="qkd_in_practice"
        title="From Raw Bits to a Secret Key"
        lede="BB84 leaves Alice and Bob with two sifted keys that differ in a fraction Q of places, and an eavesdropper who may know something about them. This chapter does the work the formula 1 − 2h(Q) summarises: find the errors in public, count what that tells Eve, hash her knowledge away, and then face the fact that a laser does not send one photon at a time."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Run Cascade by hand on a small key and count the parities it announces.</li>
            <li>Compute the leakage of error correction and its efficiency f.</li>
            <li>Hash a key with a Toeplitz matrix and size the result with the leftover hash lemma.</li>
            <li>Find the final key length of a finite block, every subtraction listed.</li>
            <li>Compute Poisson photon-number probabilities and explain the photon-number-splitting attack.</li>
            <li>Explain decoy states and compute a key rate against distance with and without them.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-cascade') && (
      <Part
        id="part-cascade"
        index={1}
        eyebrow="Reconciliation"
        title="Finding errors by comparing parities"
        lede="How can Alice and Bob make their two keys identical without sending the keys themselves? They compare parities in public."
      >
        <Split>
        <Prose>
          <p>
            After sifting and sampling, Alice holds n bits and Bob holds n
            bits, and a fraction Q of Bob's bits are wrong. They talk over a
            public channel, which Eve hears in full but cannot change. Making
            the two keys equal over that channel is called reconciliation.
          </p>
          <p>
            The parity of a group of bits is their sum mod 2: 0 if the group
            holds an even number of 1s, 1 if odd. If Alice announces the parity
            of a block and Bob computes his own, the two differ exactly when the
            block holds an odd number of errors.
          </p>
          <p>
            Cascade, by Gilles Brassard and Louis Salvail in 1993, builds on
            that. Pass 1 cuts the key into blocks of k bits, with k about
            0.73/Q so that a block holds on average 0.73 errors. Alice
            announces every block parity. For each block whose parities
            differ, they run BINARY: Alice announces the parity of the first
            half, Bob compares, and the half that disagrees holds an odd number
            of errors. Halving again and again ends on one wrong bit after
            ⌈log2 k⌉ parities. Bob flips it.
          </p>
          <p>
            Two errors in one block give equal parities, so pass 1 cannot see
            them. Pass 2 shuffles the bits with a public random permutation and
            doubles the block size, which usually puts the two errors in
            different blocks. Then comes the step that gives Cascade its name.
            Flipping a bit in pass 2 changes the parity of the pass 1 block
            that holds it. That block had matching parities, so it now
            disagrees, and it must still hold another error. BINARY runs on it
            again, and each fix can reopen a block somewhere else.
          </p>
          <p>
            Before you step through Fig. 1, guess which of the three patterns
            never gets fixed. Press Next to follow pass 1 parity by parity, then
            Run to the end. Switch to Two that hide and run again, and watch
            every parity agree while both errors survive.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="cascade"
            label="Cascade, step by step"
            caption="48 bits with 3 errors (shown filled), so pass 1 uses blocks of 12. Press Next: each step is one announced parity or one fix, and the outlined bits are the block or half being compared. With two errors in one block, pass 1 misses both and pass 2 finds them. In the third pattern the two errors share a block in every pass and are never found."
          >
            <KpCascade />
          </Figure>

          <Takeaway>
            Cascade compares block parities, halves each block that disagrees
            (⌈log2 k⌉ parities), then shuffles, doubles the block size and
            reopens earlier blocks after every fix.
          </Takeaway>

          <Trap
            claim="Once Cascade finishes, the keys are guaranteed equal."
            truth="Two errors that share a block in every pass are never seen. Real systems therefore finish with a check: both sides hash their keys and compare the hashes, and abort if they differ."
          />
        </Rail>
        </Split>

        <Worked
          title="10,000 bits at Q = 3%"
          question="Cascade runs four passes on a 10,000-bit key with 300 errors. Follow the passes in the run the lab shows by default."
          steps={[
            { do: 'k = 0.73/0.03 ≈ 24, so pass 1 has 417 blocks and announces 417 parities.', why: '10,000/24 rounded up.' },
            { do: 'Pass 1 fixes 164 errors. 136 remain, sitting in pairs (or fours) inside blocks.', why: 'Even numbers of errors leave the parity unchanged.' },
            { do: 'Pass 2 (blocks of 48, shuffled) fixes 134 errors, 67 of them by reopening pass 1 blocks. 2 remain.', why: 'Each fix in pass 2 makes a pass 1 block odd again.' },
            { do: 'Pass 3 (blocks of 96) fixes the last 2; pass 4 finds nothing.', why: 'The keys now agree.' },
          ]}
          answer={<p>All 300 errors are found, at a cost of 2,239 announced parities. Part 02 asks what those 2,239 bits tell Eve.</p>}
        />

        <SelfCheck
          question="A block of 32 bits has disagreeing parities. How many more parities does BINARY announce to find one error?"
          answer="log2 32 = 5. Each parity halves the block: 32, 16, 8, 4, 2, 1."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-leakage') && (
      <Part
        id="part-leakage"
        index={2}
        eyebrow="Leakage"
        title="Every parity is a bit Eve reads"
        lede="Every parity Alice announces is one Eve hears too. So how much does fixing the errors tell her, and how little could it?"
      >
        <Split>
        <Prose>
          <p>
            A parity is one equation the key satisfies. Eve hears it, so each
            announced parity can reduce her uncertainty about the key by up to
            one bit. The number of parities announced is therefore called the
            leakage of reconciliation.
          </p>
          <p>
            How little could any method leak? Bob's key differs from Alice's
            by an error pattern in which each bit is wrong with probability Q.
            The <LessonLink id="quantum_entropy" /> lesson showed that such a
            pattern carries h(Q) bits of uncertainty per bit, where
            h(Q) = −Q log2 Q − (1 − Q) log2(1 − Q). To remove that uncertainty
            Bob must be told at least n h(Q) bits. This is the Shannon limit.
          </p>
          <MathText value="\text{leaked} \;=\; f \, n \, h(Q), \qquad f \;\ge\; 1" display />
          <p>
            The number f is the efficiency of the method. f = 1 is perfect, and
            every real method has f above 1. We measure ours: on 10,000-bit keys
            at Q = 3%, averaged over five error patterns, our Cascade gives
            f = 1.16, and it rises slowly with Q (Fig. 2). Published Cascade
            variants report figures in the same range, and modern
            error-correcting codes such as LDPC codes come closer to 1.
          </p>
          <p>
            In Fig. 2, predict whether Cascade ever drops below the dashed
            Shannon limit. Drag Q and read the efficiency f beside each dot: the
            dot stays 13% to 23% above the limit, so f never falls under 1.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="leakage"
            label="Leakage against the Shannon limit"
            caption="The dashed curve is h(Q), the fewest bits per key bit that any reconciliation can announce. Each dot is a real Cascade run on 10,000 bits, counted parity by parity. Slide Q: the dots sit 13% to 23% above the curve, which is the efficiency f in the readout."
          >
            <KpLeakage />
          </Figure>

          <Takeaway>
            Reconciliation leaks f n h(Q) bits to Eve, with f ≥ 1. Cascade on
            10,000 bits at Q = 3% gives f ≈ 1.16.
          </Takeaway>

          <Trap
            claim="A parity is about a sum, not about any one bit, so it tells Eve nothing."
            truth="A parity is one linear equation the key satisfies. Combined with what Eve learned from the photons, each one can remove a bit of her uncertainty, so each must be counted."
          />
        </Rail>
        </Split>

        <Worked
          title="The leak at Q = 3%"
          question="For the 10,000-bit run of part 01, find the Shannon limit, the leak and f."
          steps={[
            { do: 'h(0.03) = −0.03 log2 0.03 − 0.97 log2 0.97 = 0.152 + 0.043 = 0.194.', why: 'The binary entropy.' },
            { do: 'Limit: 10,000 × 0.194 = 1,944 bits.', why: 'n h(Q).' },
            { do: 'Cascade announced 2,239 parities, so f = 2,239/1,944 = 1.152.', why: 'f = leaked/(n h(Q)).' },
          ]}
          answer={<p>The leak is 2,239 bits, 15% above the limit. Over five error patterns the average is f = 1.16, the value the rest of the chapter uses.</p>}
        />

        <SelfCheck
          question="Reconciliation with f = 1.2 runs on 50,000 bits at Q = 2%. How many bits does it leak?"
          answer="h(0.02) = 0.1414, so the limit is 50,000 × 0.1414 = 7,072 bits, and the leak is 1.2 × 7,072 ≈ 8,486 bits."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-hashing') && (
      <Part
        id="part-hashing"
        index={3}
        eyebrow="Privacy amplification"
        title="Hash the key until Eve's knowledge is gone"
        lede="Alice and Bob now hold the same key, and Eve knows part of it. How do they shrink it down to the part she cannot know?"
      >
        <Split>
        <Prose>
          <p>
            Privacy amplification maps the n-bit key x to a shorter key
            y = T x of ℓ bits, where T is an ℓ × n matrix of 0s and 1s and the
            arithmetic is mod 2. Each output bit is the parity of a random
            subset of the key bits.
          </p>
          <p>
            T is a Toeplitz matrix: every diagonal is constant, so its first
            row and first column, n + ℓ − 1 random bits, fix all of it. Alice
            picks those bits at random and announces them. The family of
            Toeplitz matrices is universal: for any two different keys, the
            chance over the random matrix that they hash to the same y is
            exactly 2<sup>−ℓ</sup>. Fig. 3 lets you check what one matrix does.
          </p>
          <p>
            How long may y be? What Eve does not know is measured by the
            min-entropy H<sub>min</sub> of the key given everything she holds:
            minus log2 of her best chance of guessing the whole key. The
            leftover hash lemma says a universal hash to
          </p>
          <MathText value="\ell \;=\; H_{\min} - 2 \log_2(1/\varepsilon)" display />
          <p>
            bits gives a key that is ε close to uniform and independent of
            everything Eve holds. ε is the failure probability Alice and Bob
            accept, often 10<sup>−10</sup>.
          </p>
          <p>
            For BB84 the security proof of Shor and Preskill bounds Eve's
            information from the photons by h of the phase error rate: the
            error rate the key bits would show if they had been measured in
            the other basis. Because BB84 uses both bases at random, that rate
            is estimated by the bit error rate Q, and for long keys the two
            are equal. Add the reconciliation leak and the fraction left is
          </p>
          <MathText value="r \;=\; 1 - h(Q) - f\,h(Q)" display />
          <p>
            At f = 1 this is 1 − 2h(Q), the rule of
            the <LessonLink id="quantum_key_distribution" /> lesson, which
            reaches zero at Q ≈ 11%.
          </p>
          <p>
            In Fig. 3, toggle one input bit and predict how many of the three
            output bits change. Then press New random matrix and watch the same
            key hash to a different output.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="toeplitz"
            label="A Toeplitz hash"
            caption="Eight key bits in, three out. The matrix is constant along each diagonal, so 10 random bits define it. Filled cells are where a 1 in the matrix meets a 1 in the key; each output bit is the parity of its row's filled cells. Toggle one key bit and some outputs flip; draw a new matrix and the same key gives a different hash."
          >
            <KpToeplitz />
          </Figure>

          <Takeaway>
            A random Toeplitz matrix hashes the key to
            ℓ = H<sub>min</sub> − 2 log2(1/ε) bits. For long keys the secret fraction is 1 − h(Q) − f h(Q).
          </Takeaway>

          <Trap
            claim="Privacy amplification needs a secret random matrix."
            truth="The matrix is announced in public. Security comes from choosing it at random after Eve has already acted: she cannot tune her attack to a hash she did not know."
          />
        </Rail>
        </Split>

        <Worked
          title="Two ways to count the cost"
          question="Eve's min-entropy about a key is 1,000 bits and ε = 10⁻¹⁰. How long can the final key be? Then find the asymptotic fraction at Q = 3% for f = 1 and f = 1.16."
          steps={[
            { do: '2 log2(10¹⁰) = 2 × 33.2 = 66.4 bits.', why: 'The price of being ε close to uniform.' },
            { do: 'ℓ = 1,000 − 66.4, rounded down: 933 bits.', why: 'The leftover hash lemma.' },
            { do: 'At f = 1: r = 1 − 2 × 0.194 = 0.611.', why: 'r = 1 − h(Q) − f h(Q).' },
            { do: 'At f = 1.16: r = 1 − 0.194 − 0.225 = 0.580.', why: 'The extra 16% of leakage costs three points.' },
          ]}
          answer={<p>933 bits survive from 1,000 bits of min-entropy. For a long key at 3% error, 58% of the sifted key becomes secret with our Cascade.</p>}
        />

        <SelfCheck
          question="For a universal family hashing to ℓ = 20 bits, what is the chance that two different keys collide?"
          answer="2⁻²⁰, about one in a million, whatever the two keys are. That guarantee, over the random choice of matrix, is what the leftover hash lemma uses."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-finite') && (
      <Part
        id="part-finite"
        index={4}
        eyebrow="Finite keys"
        title="A sample is not the true error rate"
        lede="The secret fraction assumed Q was known exactly. What does it cost that a real block only estimates Q from a sample?"
      >
        <Split>
        <Prose>
          <p>
            Alice and Bob estimate the error rate from k test bits that they
            compare in public and then discard. The true phase error rate of
            the key bits could be higher than the sample shows. A security
            proof must allow for the worst value consistent with the sample,
            except with probability ε.
          </p>
          <p>
            A simple margin comes from Hoeffding's inequality: the true rate
            exceeds the sampled one by more than
          </p>
          <MathText value="\delta \;=\; \sqrt{\frac{\ln(1/\varepsilon)}{2k}}" display />
          <p>
            with probability at most ε. This is a simplified bound, chosen
            because it is short. Tomamichel, Lim, Gisin and Renner (2012) give
            the tight treatment, which yields more key.
          </p>
          <p>
            The final length of a block of n bits is then every subtraction in
            turn:
          </p>
          <MathText value="\ell \;=\; n \;-\; n\,h(Q + \delta) \;-\; \text{leak} \;-\; \log_2\tfrac{1}{\varepsilon} \;-\; 2\log_2\tfrac{1}{\varepsilon}" display />
          <p>
            The third term pays for the hash that checks the keys agree after
            Cascade, and the last for privacy amplification. In Fig. 4 the test
            sample has as many bits as the key, ε = 10<sup>−10</sup> and f = 1.16. Small
            blocks give no key at all: at Q = 3% the block must hold at least
            696 bits.
          </p>
          <p>
            In Fig. 4, predict what happens to the secret fraction as the block
            shrinks. Drag the block size down and watch it fall to zero near 696
            bits at Q = 3%; raise Q and that smallest useful block grows.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="finite"
            label="Key fraction against block size"
            caption="The curve is ℓ/n for a block of n bits, with n test bits, ε = 10⁻¹⁰ and f = 1.16. The dashed line is the long-key limit 1 − h(Q) − f h(Q). At Q = 3% no key comes out below 696 bits; at 10,000 bits the fraction is 0.42 against a limit of 0.58. Raise Q and the smallest useful block grows."
          >
            <KpFinite />
          </Figure>

          <Takeaway>
            A finite block bounds the phase error at Q + √(ln(1/ε)/(2k)) and
            pays log2(1/ε) for checking and 2 log2(1/ε) for hashing. Small
            blocks give no key.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="The 10,000-bit block, to the last bit"
          question="Find the final key length of the block of part 01: n = 10,000, Q = 3%, 10,000 test bits, leak 2,239, ε = 10⁻¹⁰."
          steps={[
            { do: 'δ = √(ln(10¹⁰)/20,000) = √(23.03/20,000) = 0.0339, so Q + δ = 0.0639.', why: 'Hoeffding margin.' },
            { do: 'Phase term: 10,000 × h(0.0639) = 10,000 × 0.343 = 3,429 bits.', why: 'Eve\'s information from the photons, at the worst rate.' },
            { do: 'Leak 2,239; check hash 33.2; privacy amplification 66.4.', why: 'log2(10¹⁰) = 33.2.' },
            { do: 'ℓ = 10,000 − 3,429 − 2,239 − 33.2 − 66.4 = 4,232 bits.', why: 'Rounded down.' },
          ]}
          answer={<p>4,232 secret bits. Without the finite terms the same block would give 10,000 − 1,944 − 2,239 = 5,817: the statistics cost about a quarter of the key.</p>}
        />

        <SelfCheck
          question="Why does a larger block help, if every bit is checked at the same error rate?"
          answer="The margin δ shrinks as 1/√k, and the fixed costs of about 100 bits are spread over more bits. At 1,000 bits the fraction is 0.098; at a million it is 0.563."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-pns') && (
      <Part
        id="part-pns"
        index={5}
        eyebrow="Weak laser pulses"
        title="Some pulses carry two photons"
        lede="BB84 assumes one photon per pulse. What goes wrong when a real laser sometimes sends two?"
      >
        <Split>
        <Prose>
          <p>
            A single-photon source is hard to build, so most QKD systems dim a
            laser until each pulse holds, on average, μ photons with μ well
            below 1. The number of photons n in one such pulse follows the
            Poisson distribution:
          </p>
          <MathText value="P(n) \;=\; e^{-\mu}\,\frac{\mu^n}{n!}" display />
          <p>
            At μ = 0.1, 90.5% of pulses are empty, 9.05% hold one photon and
            0.468% hold two or more. Every photon in a pulse carries the same
            bit in the same basis.
          </p>
          <p>
            The photon-number-splitting (PNS) attack uses this. Eve measures
            how many photons a pulse holds, which she can do without disturbing
            their polarisation. She blocks every single-photon pulse. From each
            multi-photon pulse she keeps one photon in a memory and sends the
            rest to Bob over a channel with less loss than the real fibre, so
            Bob's click rate looks normal. When the bases are announced she
            measures her stored photons in the right basis. She learns those
            bits completely and causes no errors.
          </p>
          <p>
            The attack works when the multi-photon pulses alone could produce
            all of Bob's clicks. Gottesman, Lo, Lütkenhaus and Preskill (GLLP,
            2004) showed how to get a secure key anyway: assume the worst, that
            every multi-photon pulse was detected and is known to Eve, and
            extract key only from the remaining fraction 1 − Δ of detections,
            where Δ = P(n ≥ 2)/Q<sub>μ</sub> and Q<sub>μ</sub> is the fraction
            of pulses Bob detects (the gain). The price is a small μ, and a short range.
          </p>
          <p>
            Before moving μ in Fig. 5, guess whether the two-or-more share grows
            faster than μ itself. Slide μ and read it: 4.9% of non-empty pulses
            at μ = 0.1, already 23% by μ = 0.5.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="poisson"
            label="Photons per pulse"
            caption="Slide the mean photon number μ. The bars are the chances of 0, 1, 2 and 3 or more photons in one pulse, and the bars for two and three or more photons are the pulses a photon-number-splitting attack can read. At μ = 0.1 they are 4.9% of the pulses that carry any photon; at μ = 0.5 they are 23%."
          >
            <KpPoisson />
          </Figure>

          <Takeaway>
            Laser pulses carry a Poisson number of photons. P(n ≥ 2) = 0.00468
            at μ = 0.1. Eve can read multi-photon pulses without causing errors,
            so without decoys μ must stay below the channel transmittance.
          </Takeaway>

          <Trap
            claim="The error rate would reveal a photon-number-splitting attack."
            truth="Eve measures only the photon number, which does not disturb the encoded bit, and reads her copy in the announced basis. Bob's error rate and click rate both look normal."
          />
        </Rail>
        </Split>

        <Worked
          title="μ = 0.1 over 25 km of fibre"
          question={<>Find P(1) and P(n ≥ 2) at μ = 0.1. Bob detects a fraction Q<sub>μ</sub> = 1.34 × 10⁻³ of pulses at 25 km. Can multi-photon pulses explain all his clicks?</>}
          steps={[
            { do: <>P(0) = e<sup>−0.1</sup> = 0.905 and P(1) = 0.1 × 0.905 = 0.0905.</>, why: 'Poisson.' },
            { do: 'P(n ≥ 2) = 1 − 0.90484 × 1.1 = 0.00468.', why: '1 − P(0) − P(1), with P(0) kept to five figures.' },
            { do: 'Δ = 0.00468/0.00134 = 3.48.', why: 'More multi-photon pulses than clicks.' },
          ]}
          answer={<p>Yes: Eve could block every single photon and still supply all of Bob's clicks from multi-photon pulses, so without new tools no key is safe at μ = 0.1 and 25 km. With this system's 4.5% detectors the same holds even at 0 km.</p>}
        />

        <SelfCheck
          question="Why can GLLP not simply use μ = 0.5 to get more clicks?"
          answer="At μ = 0.5, P(n ≥ 2) = 0.090, far above the gain at any useful distance, so Δ ≥ 1 and nothing is safe. GLLP must keep μ around the channel transmittance, near 0.03 at 0 km for this system, and the rate falls as the square of the transmittance."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-decoy') && (
      <Part
        id="part-decoy"
        index={6}
        eyebrow="Decoy states"
        title="Pulses Eve cannot tell apart"
        lede="If Eve can read a two-photon pulse for free, how do Alice and Bob measure what their single photons alone carry? They vary the intensity."
      >
        <Split>
        <Prose>
          <p>
            The decoy method was proposed by Hwang in 2003 and made practical
            by Lo, Ma and Chen and by Wang in 2005. Alice sends most pulses at
            a signal intensity μ and some at other intensities, the decoys. A
            pulse that holds n photons is the same physical object whatever
            intensity it came from. So the yield Y<sub>n</sub>, the chance
            that an n-photon pulse makes Bob click, and its error rate
            e<sub>n</sub> do not depend on the intensity.
          </p>
          <p>
            Bob's gain at intensity μ is then a sum over photon numbers,
            Q<sub>μ</sub> = Σ Y<sub>n</sub> P(n). Measuring the gain at
            several intensities gives several equations in the same unknowns
            Y<sub>n</sub>. If Eve blocks single photons, Y<sub>1</sub> drops
            and the gains at different intensities stop fitting a normal
            channel, so she is caught. With enough decoys the equations fix
            Y<sub>1</sub> and e<sub>1</sub>.
          </p>
          <p>
            We use the model of Lo, Ma and Chen with infinitely many decoys
            and the parameters they took from the GYS experiment (Gobby, Yuan
            and Shields 2004). The channel transmittance is
            η = 10<sup>−αL/10</sup> η<sub>Bob</sub> for L km of fibre, with
            fibre loss α = 0.21 dB/km and detector efficiency
            η<sub>Bob</sub> = 4.5%. Dark counts give a click on an empty pulse
            with probability Y<sub>0</sub> = 1.7 × 10⁻⁶, right or wrong at
            random, so with error ½. The optics flip a bit with probability
            e<sub>d</sub> = 3.3%, and reconciliation runs at f = 1.22. Then
          </p>
          <MathText value="Q_\mu = Y_0 + 1 - e^{-\eta\mu}, \qquad E_\mu Q_\mu = \tfrac12 Y_0 + e_d\,(1 - e^{-\eta\mu})" display />
          <MathText value="Y_1 \approx Y_0 + \eta, \qquad e_1 = \frac{\tfrac12 Y_0 + e_d\,\eta}{Y_1}, \qquad Q_1 = Y_1\,\mu\,e^{-\mu}" display />
          <p>
            Key is extracted from the single-photon detections
            Q<sub>1</sub>, while reconciliation pays for every detection
            Q<sub>μ</sub> at error rate E<sub>μ</sub>.
          </p>
          <p>
            In Fig. 6, set μ = 0.5 and predict what the bottom bar (what GLLP may
            trust without decoys) does as the distance grows. Drag the distance:
            the single-photon share holds near 61% while that bottom bar stays
            empty.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="decoy"
            label="Which detections can be trusted"
            caption="Set the distance and μ. The top bar is every detection. The middle bar is the share from single-photon pulses, which the decoy method measures: about 61% at μ = 0.5, at any distance. The bottom bar is what GLLP may trust without decoys, all detections minus every multi-photon pulse. At μ = 0.5 it is empty at every distance."
          >
            <KpDecoy />
          </Figure>

          <Takeaway>
            Decoy pulses share Y<sub>n</sub> and e<sub>n</sub> with the
            signal, so the gains at several intensities reveal Y<sub>1</sub>{' '}
            and e<sub>1</sub>. Key comes from Q<sub>1</sub>[1 − h(e<sub>1</sub>)],
            and μ can be about 0.5.
          </Takeaway>

          <RealWorld title="Two decoys are enough">
            Real systems use a signal and one or two decoys, often a weak pulse
            and the vacuum. Bounds on Y<sub>1</sub> and e<sub>1</sub> from so
            few intensities come close to the infinite-decoy rate used here.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="50 km at μ = 0.479"
          question={<>With the GYS parameters at 50 km and μ = 0.479 (the best μ there), find η, Q<sub>μ</sub>, E<sub>μ</sub>, Y<sub>1</sub>, e<sub>1</sub>, Q<sub>1</sub> and the rate R = ½{'{'}−Q<sub>μ</sub> f h(E<sub>μ</sub>) + Q<sub>1</sub>[1 − h(e<sub>1</sub>)]{'}'} with f = 1.22.</>}
          steps={[
            { do: <>η = 10<sup>−0.21 × 50/10</sup> × 0.045 = 0.0891 × 0.045 = 4.01 × 10⁻³.</>, why: '10.5 dB of fibre loss.' },
            { do: <>Q<sub>μ</sub> = 1.7 × 10⁻⁶ + 1 − e<sup>−0.00192</sup> = 1.92 × 10⁻³, and E<sub>μ</sub> = 3.34%.</>, why: 'Detections are mostly signal; dark counts add a little error.' },
            { do: <>Y<sub>1</sub> = 4.01 × 10⁻³, e<sub>1</sub> = 3.32%, Q<sub>1</sub> = Y<sub>1</sub> × 0.479 × e<sup>−0.479</sup> = 1.19 × 10⁻³.</>, why: '62% of the detections came from single photons.' },
            { do: 'Reconciliation: 1.92 × 10⁻³ × 1.22 × h(0.0334) = 4.95 × 10⁻⁴.', why: 'h(0.0334) = 0.211.' },
            { do: 'Single photons: 1.19 × 10⁻³ × (1 − 0.210) = 9.40 × 10⁻⁴.', why: 'h(0.0332) = 0.210.' },
          ]}
          answer={<p>R = ½ (9.40 − 4.95) × 10⁻⁴ = 2.23 × 10⁻⁴ secret bits per pulse. Without decoys the best μ at 50 km gives no key at all.</p>}
        />

        <SelfCheck
          question="Why must the decoy intensity be chosen at random for each pulse?"
          answer="If Eve knew which pulses were decoys she could treat them as a normal channel and attack only the signal pulses. Chosen at random, an n-photon pulse gives her no way to tell, so her attack has to change the yields of every intensity alike."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-rate') && (
      <Part
        id="part-rate"
        index={7}
        eyebrow="The whole link"
        title="Key rate against distance"
        lede="How far can one fibre carry a key, and how much does a decoy pulse buy? Put every step together and one formula in the distance answers both."
      >
        <Split>
        <Prose>
          <p>
            Each term of the decoy rate is a step of this chapter:
          </p>
          <MathText value="R \;=\; q\,\big\{ -\,Q_\mu\, f\, h(E_\mu) \;+\; Q_1\,[1 - h(e_1)] \big\}" display />
          <p>
            q = ½ is sifting: half the pulses are measured in the wrong basis.
            Q<sub>μ</sub> f h(E<sub>μ</sub>) is the leakage of reconciliation,
            paid on every detection. Q<sub>1</sub>[1 − h(e<sub>1</sub>)] is
            what privacy amplification can keep from the single-photon
            detections. R counts secret bits per pulse
            sent. The finite-key terms of part 04 are left out here, so this is
            the rate of a very long run.
          </p>
          <p>
            With the GYS parameters of part 06 (0.21 dB/km, 4.5% detector
            efficiency, Y<sub>0</sub> = 1.7 × 10⁻⁶, e<sub>d</sub> = 3.3%,
            f = 1.22) and the best μ at each distance, the decoy rate is
            2.55 × 10⁻³ bits per pulse at 0 km, with μ = 0.49. It falls in a
            straight line on the log scale of Fig. 7, the fibre's exponential
            loss, until dark counts dominate and E<sub>μ</sub> climbs towards
            ½. The key ends at 142 km. Without decoys the best μ is 0.026 at
            0 km, the rate is 1.5 × 10⁻⁴, and the key ends at 40 km.
          </p>
          <p>
            These ranges belong to the 2004 detectors. Where the key ends is
            set mostly by the dark count rate, so today's detectors, with far
            fewer dark counts, run the same calculation out to a few hundred
            kilometres. Even then the decoy curve falls as the transmittance
            η. The <LessonLink id="quantum_networking" /> lesson shows that no
            point-to-point protocol can beat a bound of that shape, and why
            repeaters are needed beyond it.
          </p>
          <p>
            In Fig. 7, predict how much further decoys reach. Drag the distance
            and read both rates: the solid decoy curve ends at 142 km, the
            dashed no-decoy curve at 40 km, from the same hardware.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="rate"
            label="Key rate against distance"
            caption="Secret bits per pulse on a log scale, with the best μ at each distance, for the GYS link: 0.21 dB/km, 4.5% detector efficiency, dark counts 1.7 × 10⁻⁶ per pulse, 3.3% optical error, f = 1.22. Solid: decoy states, from 2.55 × 10⁻³ at 0 km to zero at 142 km. Dashed: no decoys (GLLP), from 1.5 × 10⁻⁴ to zero at 40 km. Drag the distance to read both rates and the best μ."
          >
            <KpRate />
          </Figure>

          <Takeaway>
            R = q{'{'}−Q<sub>μ</sub> f h(E<sub>μ</sub>) + Q<sub>1</sub>[1 − h(e<sub>1</sub>)]{'}'}.
            With the GYS parameters decoy states reach 142 km against 40 km
            without.
          </Takeaway>

          <RealWorld title="Where real systems are">
            Decoy-state BB84 is the standard design in commercial and field
            systems. Long networks join links of tens of kilometres through
            trusted relay nodes, and the Micius satellite (2017) shared keys
            from orbit. Twin-field QKD (Lucamarini and colleagues, 2018)
            reaches further by meeting in the middle. Attacks on detectors,
            such as blinding, led to measurement-device-independent QKD (Lo,
            Curty and Qi 2012).
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Ranges and best intensities"
          question="With the GYS parameters (0.21 dB/km, 4.5% detectors, dark counts 1.7 × 10⁻⁶, 3.3% optical error, f = 1.22) and the best μ at each distance, compare decoy and no-decoy links at 0 km and find where each ends."
          steps={[
            { do: 'Decoy, 0 km: best μ = 0.486, R = 2.55 × 10⁻³.', why: 'μ near 0.5 balances more single photons against more multi-photon pulses.' },
            { do: 'No decoys, 0 km: best μ = 0.026, R = 1.53 × 10⁻⁴.', why: 'Δ < 1 forces P(n ≥ 2) below the gain.' },
            { do: 'The rates reach zero at 142.2 km with decoys and 40.2 km without.', why: 'Bisection on the distance.' },
          ]}
          answer={<p>Decoys give 17 times the rate at 0 km and 3.5 times the range, from the same hardware. Only the choice of pulse intensities changed.</p>}
        />

        <SelfCheck
          question="Why does the decoy rate end at a finite distance, if the single-photon part never reaches zero?"
          answer={<>As η falls, dark counts become a larger share of detections. E<sub>μ</sub> and e<sub>1</sub> rise towards ½, and the leakage term Q<sub>μ</sub> f h(E<sub>μ</sub>) overtakes the single-photon term. With these parameters that happens at 142 km.</>}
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
        lede="Seven claims, each next to the formula or the figure that supports it."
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
            Sift, sample, reconcile (leak f n h(Q)), check, hash (2 log2(1/ε)).
            Use decoy pulses so that the single-photon part can be measured.
            What remains is the secret key.
          </Takeaway>

          <SelfCheck
            question="In one sentence: why is the final key shorter than the sifted key?"
            answer="Because every bit Eve could know, from the photons (h of the phase error), from the public parities (f h(Q)) and from the statistics of a finite sample, has to be hashed away."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below runs Cascade on a block you choose and hashes it to its final length, then sets up a fibre link with and without decoys. The course capstone, the <Link to="/projects/bb84-quantum-key-distribution" className="lesson-link">BB84 project</Link>, runs the protocol end to end.</>}
        settled={[
          'Run Cascade and count the parities it reveals.',
          'Compute the leakage f n h(Q) and the efficiency f.',
          'Hash with a Toeplitz matrix and size the key with the leftover hash lemma.',
          'Find the final length of a finite block.',
          'Explain the photon-number-splitting attack and how decoy states defeat it.',
          'Compute a key rate against distance.',
        ]}
        deferred={[
          {
            k: 'Tight finite-key proofs',
            v: 'Tomamichel, Lim, Gisin and Renner (2012) give a much tighter bound than the Hoeffding margin here, and later work extends that kind of analysis to systems with a few decoy intensities.',
          },
          {
            k: 'Modern error correction',
            v: 'LDPC and polar codes reconcile in one round of messages with f around 1.05 to 1.1, where Cascade needs many rounds of parities.',
          },
          {
            k: 'Beyond one link',
            v: <>Repeaters and the repeaterless bound: the <LessonLink id="quantum_repeaters" /> lesson builds the swapping and purification a repeater needs.</>,
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
